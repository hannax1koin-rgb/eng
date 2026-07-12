#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Serve a built SPA directory with history fallback.

This helper is intentionally dependency-free. It is useful for documentation
capture in environments where frontend node_modules are unavailable but a
previous dist build exists.
"""

from __future__ import annotations

import argparse
import http.server
import os
import socketserver
import sys
from pathlib import Path
from typing import Optional


if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")
if hasattr(sys.stderr, "reconfigure"):
    sys.stderr.reconfigure(encoding="utf-8")


class SpaFallbackHandler(http.server.SimpleHTTPRequestHandler):
    index_path: Optional[Path] = None

    def send_head(self):  # type: ignore[override]
        requested = Path(self.translate_path(self.path))
        if requested.exists() and requested.is_file():
            return super().send_head()
        if "." not in Path(self.path.split("?", 1)[0]).name and self.index_path and self.index_path.exists():
            self.path = "/index.html"
        return super().send_head()

    def log_message(self, format: str, *args) -> None:  # noqa: A002
        print("%s - - [%s] %s" % (self.address_string(), self.log_date_time_string(), format % args), flush=True)


def main() -> int:
    parser = argparse.ArgumentParser(description="Serve a built SPA with index.html fallback.")
    parser.add_argument("--directory", default="dist", help="Built frontend directory.")
    parser.add_argument("--host", default="127.0.0.1", help="Host to bind.")
    parser.add_argument("--port", type=int, default=4173, help="Port to bind.")
    args = parser.parse_args()

    root = Path(args.directory).resolve()
    if not (root / "index.html").exists():
        raise SystemExit(f"index.html not found in {root}")

    os.chdir(root)
    SpaFallbackHandler.index_path = root / "index.html"
    with socketserver.TCPServer((args.host, args.port), SpaFallbackHandler) as httpd:
        print(f"Serving {root} at http://{args.host}:{args.port}", flush=True)
        httpd.serve_forever()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
