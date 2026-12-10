"""Encode user-facing Gmail labels for the existing IMAP adapter."""

import base64


def imap_label_name(value):
    result = []
    pending = []

    def flush():
        if pending:
            encoded = base64.b64encode("".join(pending).encode("utf-16-be")).decode("ascii")
            result.append("&" + encoded.rstrip("=").replace("/", ",") + "-")
            pending.clear()

    for character in value:
        if " " <= character <= "~":
            flush()
            result.append("&-" if character == "&" else character)
        else:
            pending.append(character)
    flush()
    return "".join(result)
