
from rest_framework.permissions import BasePermission
class IsCustomAdmin(BasePermission):

    def has_permission(self, request, view):

        user = request.user

        return (
            user
            and user.is_authenticated
            and user.role == 'admin'
            and user.is_staff
            and user.is_superuser
            and user.is_active
            and not user.is_blocked
            and user.is_email_verified
        )
