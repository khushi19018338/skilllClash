from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy.exc import SQLAlchemyError
from database import get_db
from models import Invite, User, Company, LearningPath
from schemas import InviteOut
from datetime import datetime, timezone
import logging

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/invites", tags=["Invites"])


@router.post("/send/{company_id}/{user_id}", response_model=InviteOut)
def send_invite(company_id: int, user_id: int, db: Session = Depends(get_db)):
    # validate company exists
    company = db.query(Company).filter(Company.id == company_id).first()
    if not company:
        raise HTTPException(status_code=404, detail="Company not found")

    # validate user exists
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    # user already in a company
    if user.company_id:
        raise HTTPException(status_code=400, detail="User already belongs to a company")

    # check duplicate pending invite
    existing = db.query(Invite).filter(
        Invite.company_id == company_id,
        Invite.user_id    == user_id,
        Invite.status     == "pending"
    ).first()
    if existing:
        raise HTTPException(status_code=409, detail="Invite already sent")

    try:
        invite = Invite(company_id=company_id, user_id=user_id)
        db.add(invite)
        db.commit()
        db.refresh(invite)

        # enrich response
        invite.company_name = company.name
        invite.user_name    = user.name
        invite.user_email   = user.email
        return invite
    except SQLAlchemyError as e:
        db.rollback()
        logger.error(f"DB error: {e}")
        raise HTTPException(status_code=500, detail="Failed to send invite")


@router.post("/respond/{invite_id}")
def respond_invite(invite_id: int, action: str, db: Session = Depends(get_db)):
    # action = "accept" | "decline"
    if action not in ("accept", "decline"):
        raise HTTPException(status_code=400, detail="Action must be accept or decline")

    invite = db.query(Invite).filter(Invite.id == invite_id).first()
    if not invite:
        raise HTTPException(status_code=404, detail="Invite not found")
    if invite.status != "pending":
        raise HTTPException(status_code=400, detail="Invite already responded to")

    try:
        invite.status       = "accepted" if action == "accept" else "declined"
        invite.responded_at = datetime.now(timezone.utc)

        # if accepted → update user's company_id
        if action == "accept":
            user = db.query(User).filter(User.id == invite.user_id).first()
            if user:
                user.company_id = invite.company_id

        db.commit()
        return {"detail": f"Invite {invite.status}", "status": invite.status}
    except SQLAlchemyError as e:
        db.rollback()
        logger.error(f"DB error: {e}")
        raise HTTPException(status_code=500, detail="Failed to respond to invite")


@router.get("/user/{user_id}", response_model=list[InviteOut])
def get_user_invites(user_id: int, db: Session = Depends(get_db)):
    invites = db.query(Invite).filter(Invite.user_id == user_id).all()
    result  = []
    for inv in invites:
        company = db.query(Company).filter(Company.id == inv.company_id).first()
        inv.company_name = company.name if company else ""
        inv.user_name    = ""
        inv.user_email   = ""
        result.append(inv)
    return result


@router.get("/company/{company_id}", response_model=list[InviteOut])
def get_company_invites(company_id: int, db: Session = Depends(get_db)):
    invites = db.query(Invite).filter(Invite.company_id == company_id).all()
    result  = []
    for inv in invites:
        user = db.query(User).filter(User.id == inv.user_id).first()
        inv.company_name = ""
        inv.user_name    = user.name  if user else ""
        inv.user_email   = user.email if user else ""
        result.append(inv)
    return result


@router.get("/company/{company_id}/pending")
def get_pending_invites(company_id: int, db: Session = Depends(get_db)):
    invites = db.query(Invite).filter(
        Invite.company_id == company_id,
        Invite.status     == "pending"
    ).all()
    result = []
    for inv in invites:
        user = db.query(User).filter(User.id == inv.user_id).first()
        result.append({
            "invite_id":  inv.id,
            "user_id":    inv.user_id,
            "user_name":  user.name  if user else "",
            "user_email": user.email if user else "",
            "created_at": inv.created_at.isoformat(),
        })
    return result


@router.delete("/{invite_id}")
def cancel_invite(invite_id: int, db: Session = Depends(get_db)):
    invite = db.query(Invite).filter(Invite.id == invite_id).first()
    if not invite:
        raise HTTPException(status_code=404, detail="Invite not found")
    if invite.status != "pending":
        raise HTTPException(status_code=400, detail="Can only cancel pending invites")
    try:
        db.delete(invite)
        db.commit()
        return {"detail": "Invite cancelled"}
    except SQLAlchemyError as e:
        db.rollback()
        raise HTTPException(status_code=500, detail="Failed to cancel invite")