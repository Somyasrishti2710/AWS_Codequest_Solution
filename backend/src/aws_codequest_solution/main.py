from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from uuid import uuid4
import qrcode
import os

app = FastAPI(title="Real Paper API")

# Temporary storage
certificates = {}

# QR code folder
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
QR_FOLDER = os.path.join(BASE_DIR, "qr_codes")

os.makedirs(QR_FOLDER, exist_ok=True)


class Certificate(BaseModel):
    student_name: str
    issuer: str
    certificate_type: str
    issue_date: str


@app.get("/")
def home():
    return {"message": "Welcome to Real Paper API!"}


# Register certificate
@app.post("/certificates")
def register_certificate(certificate: Certificate):

    certificate_id = str(uuid4())

    certificates[certificate_id] = {
        **certificate.model_dump(),
        "status": "Active"
    }

    verification_url = (
        f"http://127.0.0.1:8000/certificates/{certificate_id}"
    )

    qr = qrcode.make(verification_url)

    qr_path = os.path.join(
        QR_FOLDER,
        f"{certificate_id}.png"
    )

    qr.save(qr_path)

    return {
        "message": "Certificate registered successfully",
        "certificate_id": certificate_id,
        "certificate_details": certificates[certificate_id],
        "qr_code_path": qr_path
    }


# Verify certificate
@app.get("/certificates/{certificate_id}")
def verify_certificate(certificate_id: str):

    if certificate_id not in certificates:
        raise HTTPException(
            status_code=404,
            detail="Certificate not found"
        )

    return {
        "message": "Certificate verification result",
        "certificate_id": certificate_id,
        "status": certificates[certificate_id]["status"],
        "certificate_details": certificates[certificate_id]
    }


# Revoke certificate
@app.patch("/certificates/{certificate_id}/revoke")
def revoke_certificate(certificate_id: str):

    if certificate_id not in certificates:
        raise HTTPException(
            status_code=404,
            detail="Certificate not found"
        )

    certificates[certificate_id]["status"] = "Revoked"

    return {
        "message": "Certificate revoked successfully",
        "certificate_id": certificate_id,
        "status": "Revoked"
    }