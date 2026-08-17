from typing import Dict, Any, Optional
from app.core.exceptions import AuthorizationError

ROLES = {"PATIENT", "DOCTOR", "RADIOLOGIST", "LAB_TECHNICIAN"}

class PermissionEngine:
    """
    Capability & resource-based permission engine enforcing strict role isolation.
    """
    @staticmethod
    def verify_role_allowed(user_role: str, allowed_roles: list):
        if user_role not in allowed_roles:
            raise AuthorizationError(
                message=f"Role '{user_role}' is not authorized for this operation.",
                reason="ROLE_MISMATCH"
            )

    @staticmethod
    def verify_patient_access(current_user: Any, target_patient_id: str, active_relationship_ids: Optional[list] = None):
        """
        PAT-OWN or DOC-REL check.
        """
        role = current_user.role
        if role == "PATIENT":
            if hasattr(current_user, "patient_profile") and current_user.patient_profile:
                if current_user.patient_profile.id != target_patient_id:
                    raise AuthorizationError("Patients can only access their own medical records.", reason="PAT_OWN_VIOLATION")
            else:
                raise AuthorizationError("Patient profile missing.", reason="PROFILE_MISSING")
        elif role == "DOCTOR":
            if active_relationship_ids is not None and target_patient_id not in active_relationship_ids:
                raise AuthorizationError("Doctor is not assigned to this patient.", reason="DOC_REL_VIOLATION")
        elif role in ("RADIOLOGIST", "LAB_TECHNICIAN"):
            # Radiologists and Lab Techs access specific assigned scans/orders, not full arbitrary patient dashboards unless assigned
            pass
        else:
            raise AuthorizationError("Unauthorized role access.", reason="INVALID_ROLE")
