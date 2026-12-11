
from django.urls import path

from .views import (
    LoginView,
    RefreshView,
    LogoutView,
    ProfileView,
    ChangePasswordView,
    RegisterView,
    ForgotPasswordView,
    ResetPasswordView,
)


urlpatterns = [
    path("login/", LoginView.as_view(), name="login"),
    path("refresh/", RefreshView.as_view(), name="token-refresh"),
    path("logout/", LogoutView.as_view(), name="logout"),
    path("profile/", ProfileView.as_view(), name="profile"),
    path(
        "change-password/",
        ChangePasswordView.as_view(),
        name="change-password",
    ),
    path("register/", RegisterView.as_view(), name="register"),
    path(
        "forgot-password/",
        ForgotPasswordView.as_view(),
        name="forgot-password",
    ),
    path(
        "reset-password/",
        ResetPasswordView.as_view(),
        name="reset-password",
    ),
]
