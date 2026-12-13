from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from uuid import uuid4
import boto3
import qrcode
import os
from io import BytesIO
from botocore.exceptions import ClientError
from mangum import Mangum

app = FastAPI(title="Real Paper API")

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://aws-codequest-solution.amplify.app"
    ],
    allow_credentials=False,
    allow_methods=["GET", "POST", "PATCH", "OPTIONS"],
    allow_headers=["Content-Type"],
)

# AWS configuration
AWS_REGION = "ap-southeast-2"

DYNAMODB_TABLE = "RealPaperCertificates"
S3_BUCKET = "realpaper-qr-storage-2026"

KMS_KEY_ARN = (
    "arn:aws:kms:ap-southeast-2:451867464034:"
    "key/c7ab3d4a-b5a7-434a-a251-79599132f4cb"
)

BASE_URL = os.getenv(
    "REALPAPER_BASE_URL",
    "http://127.0.0.1:8000"
)

# AWS connections
dynamodb = boto3.resource(
    "dynamodb",
    region_name=AWS_REGION
)

table = dynamodb.Table(DYNAMODB_TABLE)

s3 = boto3.client(
    "s3",
    region_name=AWS_REGION
)


class Certificate(BaseModel):
    student_name: str
    issuer: str
    certificate_type: str
    issue_date: str


@app.get("/")
def home():
    return {
        "message": "Welcome to Real Paper API!",
        "aws_services": ["DynamoDB", "S3", "KMS"]
    }


# Register certificate
@app.post("/certificates")
def register_certificate(certificate: Certificate):

    certificate_id = str(uuid4())

    certificate_data = {
        "certificate_id": certificate_id,
        "student_name": certificate.student_name,
        "issuer": certificate.issuer,
        "certificate_type": certificate.certificate_type,
        "issue_date": certificate.issue_date,
        "status": "Active"
    }

    verification_url = (
        f"{BASE_URL}/certificates/{certificate_id}"
    )

    qr = qrcode.make(verification_url)

    image_buffer = BytesIO()
    qr.save(image_buffer, format="PNG")
    image_buffer.seek(0)

    s3_key = f"qr_codes/{certificate_id}.png"

    try:
        s3.put_object(
            Bucket=S3_BUCKET,
            Key=s3_key,
            Body=image_buffer.getvalue(),
            ContentType="image/png",
            ServerSideEncryption="aws:kms",
            SSEKMSKeyId=KMS_KEY_ARN
        )

        table.put_item(
            Item=certificate_data
        )

        qr_download_url = s3.generate_presigned_url(
            "get_object",
            Params={
                "Bucket": S3_BUCKET,
                "Key": s3_key
            },
            ExpiresIn=3600
        )

    except ClientError as error:
        print("AWS error:", error)
        raise HTTPException(
            status_code=500,
            detail="AWS operation failed. Check backend logs."
        )

    return {
        "message": "Certificate registered successfully",
        "certificate_id": certificate_id,
        "certificate_details": certificate_data,
        "qr_code_download_url": qr_download_url
    }


# Verify certificate
@app.get("/certificates/{certificate_id}")
def verify_certificate(certificate_id: str):

    try:
        response = table.get_item(
            Key={"certificate_id": certificate_id}
        )

        certificate = response.get("Item")

        if not certificate:
            raise HTTPException(
                status_code=404,
                detail="Certificate not found"
            )

        return {
            "message": "Certificate verification result",
            "certificate_id": certificate_id,
            "status": certificate["status"],
            "certificate_details": certificate
        }

    except ClientError as error:
        print("DynamoDB error:", error)
        raise HTTPException(
            status_code=500,
            detail="Database operation failed"
        )


# Revoke certificate
@app.patch("/certificates/{certificate_id}/revoke")
def revoke_certificate(certificate_id: str):

    try:
        response = table.update_item(
            Key={"certificate_id": certificate_id},
            UpdateExpression="SET #s = :status",
            ExpressionAttributeNames={
                "#s": "status"
            },
            ExpressionAttributeValues={
                ":status": "Revoked"
            },
            ConditionExpression="attribute_exists(certificate_id)",
            ReturnValues="ALL_NEW"
        )

        return {
            "message": "Certificate revoked successfully",
            "certificate_id": certificate_id,
            "status": response["Attributes"]["status"]
        }

    except ClientError as error:
        if error.response["Error"]["Code"] == "ConditionalCheckFailedException":
            raise HTTPException(
                status_code=404,
                detail="Certificate not found"
            )

        print("DynamoDB error:", error)
        raise HTTPException(
            status_code=500,
            detail="Database operation failed"
        )


# AWS Lambda handler
handler = Mangum(app)