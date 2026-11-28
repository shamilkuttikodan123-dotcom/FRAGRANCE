
from rest_framework.permissions import BasePermission
from rest_framework.exceptions import PermissionDenied


class IsCustomUser(BasePermission):

    def has_permission(self, request, view):

        user = request.user

        if not user or not user.is_authenticated:
            return False

        # Check blocked user
        if user.is_blocked:
            raise PermissionDenied({
                "code": "ACCOUNT_BLOCKED",
                "message": "Your account has been blocked by admin."
            })

        if not user.is_active:
            raise PermissionDenied({
                "code": "ACCOUNT_INACTIVE",
                "message": "Your account is inactive."
            })

        if not user.is_email_verified:
            raise PermissionDenied({
                "code": "EMAIL_NOT_VERIFIED",
                "message": "Please verify your email."
            })

        if user.role != 'customer':
            return False

        return True
