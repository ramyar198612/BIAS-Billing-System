
from rest_framework.views import exception_handler


def custom_exception_handler(exc, context):
    response = exception_handler(exc, context)

    if response is None:
        return response

    original_data = response.data

    if isinstance(original_data, dict):
        detail = original_data.get("detail", "Request failed.")
        errors = {
            key: value
            for key, value in original_data.items()
            if key != "detail"
        }
    else:
        detail = "Request failed."
        errors = {"non_field_errors": original_data}

    response.data = {
        "detail": str(detail),
        "errors": errors,
    }

    return response
