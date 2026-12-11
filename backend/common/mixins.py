
from typing import Dict, Optional


def _to_camel(snake: str) -> str:
    parts = snake.split("_")
    return parts[0] + "".join(part.title() for part in parts[1:])


class CamelCaseSerializerMixin:
    camel_case_fields: Optional[Dict[str, str]] = None

    def get_fields(self):
        fields = super().get_fields()
        mapping = self.camel_case_fields

        if mapping is None:
            mapping = {
                name: _to_camel(name)
                for name in fields.keys()
            }

        renamed = {}

        for name, field in fields.items():
            output_name = mapping.get(name, _to_camel(name))

            # Preserve the original Django model field name.
            # Explicit sources such as customer_id -> customer
            # are left unchanged.
            if output_name != name and field.source is None:
                field.source = name

            renamed[output_name] = field

        return renamed
