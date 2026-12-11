
from rest_framework.routers import DefaultRouter

from .views import ManualBillViewSet

router = DefaultRouter()
router.register("", ManualBillViewSet, basename="manual-bill")

urlpatterns = router.urls
