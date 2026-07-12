#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Generate an Arabic RTL Word manual for the web application pages.

The script is intentionally conservative with data:
- screenshots are real browser screenshots when capture flags are used
- dynamic route params are resolved from discovered links/API data, local params,
  or marked docs seed data
- cleanup deletes only records carrying docsSeed/createdBy DOCS_GENERATOR markers
"""

from __future__ import annotations

import argparse
import asyncio
import base64
import hashlib
import hmac
import html
import json
import os
import re
import shutil
import signal
import subprocess
import sys
import time
from dataclasses import dataclass, field
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Dict, Iterable, List, Optional, Sequence, Tuple
from urllib.parse import urlparse


if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")
if hasattr(sys.stderr, "reconfigure"):
    sys.stderr.reconfigure(encoding="utf-8")


DOCS_MARKER = "DOCS_GENERATOR"
PROJECT_DISPLAY_NAME = "Engineering-System"
DEFAULT_BASE_URL = "http://localhost:5173"
DEFAULT_API_BASE_URL = "http://localhost:5000/api"
DEFAULT_SCREENSHOTS_DIR = "documentation_screenshots"
SEED_REPORT_FILE = "docs_seed_report.json"

IGNORED_ROUTE_COMPONENTS = {
    "ProtectedRoute",
    "GuestLayout",
    "MainLayout",
    "Navigate",
    "RouterProvider",
    "Provider",
    "QueryClientProvider",
    "ReactQueryDevtools",
    "Toaster",
}

SECTION_FALLBACKS = {
    "home": "الرئيسية",
    "batalion-system": "منظومة الكتائب",
    "management-system": "منظومة الإدارة",
    "settings": "الإعدادات",
    "extra": "مسارات إضافية",
}

ACTION_KEYWORDS = {
    "عرض": ["read", "details", "detail", ":id"],
    "بحث": ["search", "filter", "filters"],
    "فلترة": ["filter", "columnFilters", "filters"],
    "إضافة": ["create", "add", "new"],
    "تعديل": ["update", "edit"],
    "حذف": ["delete", "remove", "confirm"],
    "عرض تفاصيل": ["read", "details", "specific"],
    "رفع ملفات": ["file", "upload", "attachments"],
    "تنزيل ملفات": ["download", "export"],
    "طباعة": ["print"],
    "تصدير": ["export", "xlsx", "excel"],
    "اعتماد": ["approve", "approval"],
    "رفض": ["reject"],
    "إرسال": ["send", "submit"],
    "إرجاع": ["return"],
}

GENERIC_PARAM_DEFAULTS = {
    "stageKey": "BATTALION_REGISTRATION",
    "branchKey": "general",
    "employeeKey": "docs-employee",
    "officeKey": "publishing",
    "stepNumber": "1",
}

MOCK_OBJECT_ID = "665f00000000000000000001"
MOCK_ROUTE_PARAM_DEFAULTS = {
    "id": MOCK_OBJECT_ID,
    "userId": "665f00000000000000000002",
    "companyId": "665f00000000000000000003",
    "projectId": "665f00000000000000000004",
    "contractId": "665f00000000000000000005",
    "billOfQuantitieId": "665f00000000000000000006",
    "boqBranchId": "665f00000000000000000007",
    "procurementId": "665f00000000000000000008",
    "subprocurementId": "665f00000000000000000009",
    "extractAdvanceId": "665f0000000000000000000a",
    "authenticationRequestId": "665f0000000000000000000b",
    "materialTransactionId": "665f0000000000000000000c",
    "incomingLetterId": "665f0000000000000000000d",
    "outgoingLetterId": "665f0000000000000000000e",
    "panelId": "665f0000000000000000000f",
    "taskWorkflowId": "665f00000000000000000010",
    "statementId": "665f00000000000000000011",
    "ownerEntityId": "665f00000000000000000012",
    **GENERIC_PARAM_DEFAULTS,
}

COLLECTION_PARAM_HINTS = [
    ("company", "companyId", "companies", "companyId"),
    ("project", "projectId", "projects", "projectId"),
    ("contract", "contractId", "contracts", "contractId"),
    ("bill-of-quantitie", "billOfQuantitieId", "billofquantities", "billOfQuantitieId"),
    ("boq-branch", "boqBranchId", "boqbranches", "boqBranchId"),
    ("extract-advances", "extractAdvanceId", "extractadvances", "extractAdvanceId"),
    ("subprocurements", "subprocurementId", "subprocurements", "subprocurementId"),
    ("procurements", "procurementId", "procurements", "procurementId"),
    ("authentication-requests", "authenticationRequestId", "authenticationrequests", "authenticationRequestId"),
    ("materials", "materialTransactionId", "materialtransactions", "materialTransactionId"),
    ("users", "userId", "users", "userId"),
    ("incoming-letters", "incomingLetterId", "incomingletters", "incomingLetterId"),
    ("outgoing-letters", "outgoingLetterId", "outgoingletters", "outgoingLetterId"),
    ("panels", "panelId", "panels", "panelId"),
    ("manager-dashboard", "taskWorkflowId", "taskworkflows", "taskWorkflowId"),
    ("contract-budget-statement", "contractBudgetStatementId", "contractbudgetstatements", "contractBudgetStatementId"),
]

KNOWN_SEED_COLLECTIONS = [
    "users",
    "organizationalunits",
    "companies",
    "projects",
    "contracts",
    "billofquantities",
    "boqbranches",
    "procurements",
    "subprocurements",
    "extractadvances",
    "authenticationrequests",
    "materialtypes",
    "materialtransactions",
    "incomingletters",
    "outgoingletters",
    "panels",
    "taskworkflows",
    "contractbudgetstatements",
]


@dataclass
class MenuItem:
    label: str
    path: str
    section: str
    parent: str = ""
    order: int = 0


@dataclass
class ComponentFeatures:
    buttons: List[str] = field(default_factory=list)
    inputs: List[str] = field(default_factory=list)
    table_headers: List[str] = field(default_factory=list)
    tabs: List[str] = field(default_factory=list)
    modals: List[str] = field(default_factory=list)
    confirmations: List[str] = field(default_factory=list)


@dataclass
class RouteDoc:
    path: str
    title: str
    component: str = ""
    component_file: str = ""
    protected: bool = True
    route_type: str = "Route"
    section: str = "مسارات إضافية"
    access: str = "Route/URL"
    parent_path: str = ""
    permissions: str = ""
    params: List[str] = field(default_factory=list)
    features: ComponentFeatures = field(default_factory=ComponentFeatures)
    screenshot: Optional[str] = None
    warnings: List[str] = field(default_factory=list)


@dataclass
class ScreenshotResult:
    route_path: str
    resolved_path: str
    screenshot: Optional[str]
    status: str
    message: str = ""


def eprint(message: str) -> None:
    print(message, file=sys.stderr)


def read_text(path: Path) -> str:
    try:
        return path.read_text(encoding="utf-8")
    except UnicodeDecodeError:
        return path.read_text(encoding="utf-8-sig", errors="replace")


def write_json(path: Path, payload: Any) -> None:
    path.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")


def load_screenshot_report(path: Path) -> List[ScreenshotResult]:
    if not path.exists():
        return []
    payload = json.loads(read_text(path))
    results: List[ScreenshotResult] = []
    for item in payload:
        results.append(
            ScreenshotResult(
                route_path=item.get("route", ""),
                resolved_path=item.get("resolvedPath", ""),
                screenshot=item.get("screenshot"),
                status=item.get("status", ""),
                message=item.get("message", ""),
            )
        )
    return results


def load_json_file(path: Optional[Path]) -> Dict[str, Any]:
    if not path:
        return {}
    if not path.exists():
        raise FileNotFoundError(f"Route params file not found: {path}")
    return json.loads(read_text(path))


def normalize_route(path: str) -> str:
    path = (path or "").strip().strip('"').strip("'")
    if not path:
        return "/"
    if path == "*":
        return "/*"
    path = "/" + path.lstrip("/")
    path = re.sub(r"/{2,}", "/", path)
    if len(path) > 1:
        path = path.rstrip("/")
    return path


def slugify(value: str, fallback: str = "page") -> str:
    value = re.sub(r"[:{}[\]$]+", "-", value)
    value = re.sub(r"[^A-Za-z0-9\u0600-\u06FF._-]+", "-", value)
    value = re.sub(r"-{2,}", "-", value).strip("-._")
    return value or fallback


def clean_text(value: str) -> str:
    value = html.unescape(value or "")
    value = re.sub(r"\{[^{}]*\}", " ", value)
    value = re.sub(r"<[^>]+>", " ", value)
    value = re.sub(r"[\n\r\t]+", " ", value)
    value = re.sub(r"\s{2,}", " ", value).strip()
    return value.strip('"').strip("'").strip()


def route_params(path: str) -> List[str]:
    params = []
    params.extend(re.findall(r":([A-Za-z_][A-Za-z0-9_]*)", path))
    params.extend(re.findall(r"\{([A-Za-z_][A-Za-z0-9_]*)\}", path))
    params.extend(re.findall(r"\[([A-Za-z_][A-Za-z0-9_]*)\]", path))
    params.extend(re.findall(r"\$([A-Za-z_][A-Za-z0-9_]*)", path))
    return list(dict.fromkeys(params))


def classify_route(path: str) -> str:
    p = path.lower()
    if p == "/login":
        return "Login"
    if any(token in p for token in ["/create", "/new"]):
        return "Create page"
    if any(token in p for token in ["/update", "/edit"]):
        return "Edit page"
    if any(token in p for token in ["/read", "/details", "/detail"]):
        return "Details page"
    if route_params(path):
        return "Dynamic route"
    return "Page"


def infer_parent_path(path: str) -> str:
    parts = [part for part in normalize_route(path).split("/") if part]
    if not parts:
        return "/"
    stop_words = {"create", "new", "update", "edit", "read", "details", "detail", "variation", "consultant-value"}
    kept = []
    for part in parts:
        if part in stop_words or part.startswith(":") or part.startswith("{") or part.startswith("[") or part.startswith("$"):
            break
        kept.append(part)
    if not kept:
        kept = parts[:1]
    return normalize_route("/" + "/".join(kept))


def title_from_path(path: str) -> str:
    if path == "/":
        return "الصفحة الرئيسية"
    segment = path.strip("/").split("/")[-1] or path.strip("/").split("/")[0]
    segment = re.sub(r"[:{}\[\]$]", "", segment)
    segment = segment.replace("-", " ").replace("_", " ")
    mapping = {
        "companies": "الشركات",
        "projects": "المشاريع",
        "contracts": "العقود",
        "procurements": "أوامر التوريد",
        "subprocurements": "طلبات التدبير",
        "bill of quantitie": "المقايسات",
        "boq branch": "فرع المقايسات",
        "extract advances": "المستخلصات",
        "authentication requests": "طلبات التصديق",
        "users": "إدارة المستخدمين",
        "profile": "الملف الشخصي",
        "materials": "الخامات",
        "incoming letters": "الخطابات الواردة",
        "outgoing letters": "الخطابات الصادرة",
        "maintenance reports": "تقارير الصيانة",
    }
    return mapping.get(segment.lower(), segment.title())


def extract_import_map(app_text: str, frontend_root: Path) -> Dict[str, str]:
    imports = {}
    for match in re.finditer(r"import\s+([A-Za-z0-9_]+)\s+from\s+[\"'](.+?)[\"'];", app_text):
        name, rel = match.groups()
        if not rel.startswith("."):
            continue
        candidate = (frontend_root / "src" / rel).resolve() if rel.startswith("./") else (frontend_root / rel).resolve()
        if candidate.suffix:
            imports[name] = str(candidate)
            continue
        for suffix in [".jsx", ".tsx", ".js", ".ts"]:
            if candidate.with_suffix(suffix).exists():
                imports[name] = str(candidate.with_suffix(suffix))
                break
        else:
            index_file = candidate / "index.jsx"
            if index_file.exists():
                imports[name] = str(index_file)
    return imports


def first_component_in_context(context: str) -> str:
    for name in re.findall(r"<([A-Z][A-Za-z0-9_]*)\b", context):
        if name not in IGNORED_ROUTE_COMPONENTS:
            return name
    return ""


def extract_permissions(context: str) -> str:
    snippets = []
    for key in ["requirePermissions", "require", "roles"]:
        match = re.search(key + r"\s*=\s*(\{[^>]+?\}|\"[^\"]+\"|'[^']+')", context, flags=re.S)
        if match:
            snippets.append(f"{key}: {clean_text(match.group(1))[:160]}")
    return " | ".join(snippets)


def extract_routes(frontend_root: Path) -> List[RouteDoc]:
    app_path = frontend_root / "src" / "App.jsx"
    app_text = read_text(app_path)
    imports = extract_import_map(app_text, frontend_root)
    lines = app_text.splitlines()
    routes: List[RouteDoc] = []
    seen = set()

    def add(path: str, component: str, protected: bool, context: str = "") -> None:
        normalized = normalize_route(path)
        key = (normalized, component)
        if key in seen:
            return
        seen.add(key)
        component_file = imports.get(component, "")
        routes.append(
            RouteDoc(
                path=normalized,
                title=title_from_path(normalized),
                component=component,
                component_file=component_file,
                protected=protected,
                route_type=classify_route(normalized),
                parent_path=infer_parent_path(normalized),
                permissions=extract_permissions(context),
                params=route_params(normalized),
            )
        )

    add("/", "Home", True)
    add("/login", "Login", False)

    for idx, line in enumerate(lines):
        match = re.search(r"path:\s*[\"']([^\"']+)[\"']", line)
        if not match:
            continue
        raw_path = match.group(1)
        normalized = normalize_route(raw_path)
        if normalized in {"/", "/login"}:
            continue
        context = "\n".join(lines[idx : min(idx + 35, len(lines))])
        component = first_component_in_context(context)
        add(normalized, component, "ProtectedRoute" in context or normalized != "/login", context)

    return routes


def extract_menu(frontend_root: Path) -> List[MenuItem]:
    sidebar = frontend_root / "src" / "components" / "ui" / "Sidebar" / "Sidebar.jsx"
    text = read_text(sidebar)
    lines = text.splitlines()
    section_titles: Dict[str, str] = {}
    for match in re.finditer(r"\[MENU_SECTIONS\.([A-Z_]+)\]:\s*[\"']([^\"']+)[\"']", text):
        section_titles[match.group(1)] = match.group(2)

    items: List[MenuItem] = []
    in_menu = False
    array_depth = 0
    current_label = ""
    current_section_key = ""
    children_stack: List[Tuple[int, str, str]] = []
    order = 0

    for line in lines:
        if "const menuStructure" in line:
            in_menu = True
        if not in_menu:
            continue
        if in_menu and line.strip().startswith("const CollapsibleSection"):
            break

        label_match = re.search(r"label:\s*[\"']([^\"']+)[\"']", line)
        if label_match:
            current_label = label_match.group(1)

        section_match = re.search(r"section:\s*MENU_SECTIONS\.([A-Z_]+)", line)
        if section_match:
            current_section_key = section_match.group(1)

        if "children:" in line and current_label:
            inherited = section_titles.get(current_section_key, SECTION_FALLBACKS.get(current_section_key, ""))
            children_stack.append((array_depth + line.count("["), current_label, inherited))

        path_match = re.search(r"path:\s*[\"']([^\"']+)[\"']", line)
        if path_match:
            order += 1
            section = section_titles.get(current_section_key, "")
            parent = ""
            if children_stack:
                _, parent, inherited_section = children_stack[-1]
                section = section or inherited_section
            items.append(
                MenuItem(
                    label=current_label or title_from_path(path_match.group(1)),
                    path=normalize_route(path_match.group(1)),
                    section=section or "مسارات إضافية",
                    parent=parent,
                    order=order,
                )
            )

        array_depth += line.count("[") - line.count("]")
        while children_stack and array_depth < children_stack[-1][0]:
            children_stack.pop()

    return items


def extract_jsx_literals(pattern: str, text: str, limit: int = 30) -> List[str]:
    values = []
    for match in re.finditer(pattern, text, flags=re.S):
        value = clean_text(match.group(1))
        if value and len(value) <= 80 and value not in values:
            values.append(value)
        if len(values) >= limit:
            break
    return values


def analyze_component(path: str) -> ComponentFeatures:
    if not path:
        return ComponentFeatures()
    file_path = Path(path)
    if not file_path.exists():
        return ComponentFeatures()
    text = read_text(file_path)
    features = ComponentFeatures()

    features.table_headers = extract_jsx_literals(r"<TableHead[^>]*>(.*?)</TableHead>", text, 25)
    features.table_headers += [v for v in extract_jsx_literals(r"<th[^>]*>(.*?)</th>", text, 25) if v not in features.table_headers]

    button_patterns = [
        r"<Button[^>]*>(.*?)</Button>",
        r"<button[^>]*>(.*?)</button>",
        r"title=\{?[\"']([^\"']+)[\"']\}?",
        r"aria-label=\{?[\"']([^\"']+)[\"']\}?",
    ]
    for pattern in button_patterns:
        for value in extract_jsx_literals(pattern, text, 25):
            if value not in features.buttons:
                features.buttons.append(value)

    input_patterns = [
        r"label=\{?[\"']([^\"']+)[\"']\}?",
        r"placeholder=\{?[\"']([^\"']+)[\"']\}?",
        r"name=\{?[\"']([^\"']+)[\"']\}?",
    ]
    for pattern in input_patterns:
        for value in extract_jsx_literals(pattern, text, 40):
            if value not in features.inputs:
                features.inputs.append(value)

    tab_candidates = extract_jsx_literals(r"\{\s*id:\s*[\"'][^\"']+[\"']\s*,\s*label:\s*[\"']([^\"']+)[\"']", text, 20)
    tab_candidates += extract_jsx_literals(r"label:\s*[\"']([^\"']+)[\"']\s*,\s*id:\s*[\"'][^\"']+[\"']", text, 20)
    if "activeTab" in text or "Tabs" in text or "tab" in file_path.name.lower():
        features.tabs = list(dict.fromkeys(tab_candidates))

    if "<Modal" in text or "Modal" in text:
        titles = extract_jsx_literals(r"<Modal[^>]*title=\{?[\"']([^\"']+)[\"']\}?", text, 15)
        features.modals = titles or ["نافذة منبثقة"]

    if "Swal.fire" in text or "window.confirm" in text:
        features.confirmations.append("رسالة تأكيد")

    return features


def attach_menu_and_features(routes: List[RouteDoc], menu: List[MenuItem]) -> None:
    menu_by_path = {item.path: item for item in menu}
    for route in routes:
        item = menu_by_path.get(route.path) or menu_by_path.get(route.parent_path)
        if item:
            route.section = item.section
            route.access = "Sidebar" if not item.parent else f"Sidebar > {item.parent}"
            if route.path == item.path:
                route.title = item.label
            elif item.label and route.title == title_from_path(route.path):
                route.title = f"{item.label} - {route.route_type}"
        route.features = analyze_component(route.component_file)


def infer_actions(route: RouteDoc) -> List[str]:
    haystack = " ".join([route.path, route.component, " ".join(route.features.buttons), " ".join(route.features.inputs)]).lower()
    actions = []
    for action, needles in ACTION_KEYWORDS.items():
        if any(needle.lower() in haystack for needle in needles):
            actions.append(action)
    if route.route_type == "Page" and "عرض" not in actions:
        actions.insert(0, "عرض")
    return actions or ["عرض"]


def element_rows(route: RouteDoc) -> List[Tuple[str, str, str, str]]:
    rows: List[Tuple[str, str, str, str]] = []
    for item in route.features.buttons[:12]:
        rows.append((item, "زر إجراء", "ينفذ إجراء مباشر أو يفتح شاشة فرعية حسب سياق الصفحة.", "قد يتطلب صلاحية مناسبة أو سجل محدد."))
    for item in route.features.inputs[:16]:
        rows.append((item, "حقل إدخال/اختيار", "يستخدم لإدخال أو فلترة بيانات الصفحة.", "تطبق عليه قواعد التحقق الموجودة في النموذج."))
    if route.features.table_headers:
        rows.append(("جدول البيانات", "يعرض سجلات الصفحة", "يدعم العرض وربما البحث والفلترة والإجراءات حسب الصفحة.", "قد يعتمد على بيانات الخادم والصلاحيات."))
    if not rows:
        rows.append(("محتوى الصفحة", "عرض محتوى وبيانات الصفحة", "يتفاعل المستخدم مع العناصر الظاهرة حسب الصلاحيات.", "تظهر البيانات حسب المسار وحالة التحميل."))
    return rows


def table_summary(route: RouteDoc) -> List[Tuple[str, str, str, str, str, str]]:
    if not route.features.table_headers:
        return []
    return [
        (
            "جدول الصفحة الرئيسي",
            "، ".join(route.features.table_headers[:12]),
            "تعرض الأعمدة بيانات السجل الأساسية ومؤشرات الحالة.",
            "عمود الإجراءات إن وجد يفتح التفاصيل أو التعديل أو الحذف.",
            "Pagination يظهر عند تفعيل مكوّن الجدول أو بيانات كثيرة.",
            "Filters/Search تظهر عند وجود حقول بحث أو Column filters.",
        )
    ]


def route_subscreens(route: RouteDoc, all_routes: Sequence[RouteDoc]) -> List[RouteDoc]:
    if route.route_type != "Page" and route.path not in {"/", "/login"}:
        return []
    related = []
    for candidate in all_routes:
        if candidate.path == route.path:
            continue
        if candidate.parent_path == route.path and candidate.route_type != "Page":
            related.append(candidate)
    return related


def discover_stack(frontend_root: Path, backend_root: Path) -> Dict[str, str]:
    frontend_pkg = json.loads(read_text(frontend_root / "package.json"))
    backend_pkg = json.loads(read_text(backend_root / "package.json")) if (backend_root / "package.json").exists() else {}
    frontend_deps = {**frontend_pkg.get("dependencies", {}), **frontend_pkg.get("devDependencies", {})}
    backend_deps = {**backend_pkg.get("dependencies", {}), **backend_pkg.get("devDependencies", {})}
    return {
        "frontend": "React / Vite" if "vite" in frontend_deps and "react" in frontend_deps else "Frontend غير محدد",
        "router": "React Router" if "react-router" in frontend_deps or "react-router-dom" in frontend_deps else "غير محدد",
        "backend": "Node.js / Express" if "express" in backend_deps else "Backend غير محدد",
        "database": "MongoDB / Mongoose" if "mongoose" in backend_deps else "غير محدد",
        "frontend_version": frontend_pkg.get("version", "غير محدد"),
        "backend_version": backend_pkg.get("version", "غير محدد"),
    }


class RouteParamResolver:
    def __init__(self, params: Dict[str, Any], seed_ids: Optional[Dict[str, str]] = None) -> None:
        self.params = params or {}
        self.defaults = self.params.get("defaults", {})
        self.seed_ids = seed_ids or {}
        self.discovered_by_route: Dict[str, Dict[str, str]] = {}
        self.discovered_defaults: Dict[str, str] = {}
        self.warnings: List[str] = []

    def add_discovered_href(self, href: str, route_patterns: Sequence[RouteDoc]) -> None:
        path = normalize_route(href.split("?")[0].split("#")[0])
        for route in route_patterns:
            params = match_route_params(route.path, path)
            if params:
                self.discovered_by_route.setdefault(route.path, {}).update(params)
                for key, value in params.items():
                    if looks_like_id(value):
                        self.discovered_defaults.setdefault(key, value)

    def add_discovered_json(self, payload: Any) -> None:
        for key, value in iter_json_ids(payload):
            if looks_like_id(str(value)):
                self.discovered_defaults.setdefault(key, str(value))
                if key in {"_id", "id"}:
                    self.discovered_defaults.setdefault("id", str(value))

    def resolve(self, route_path: str) -> Tuple[Optional[str], List[str]]:
        warnings: List[str] = []
        params = route_params(route_path)
        resolved = route_path
        route_specific = self.params.get(route_path, {})
        discovered = self.discovered_by_route.get(route_path, {})
        for param in params:
            value = (
                route_specific.get(param)
                or discovered.get(param)
                or self.defaults.get(param)
                or self.discovered_defaults.get(param)
                or self.seed_ids.get(param)
                or self.infer_seed_value(route_path, param)
            )
            if not value:
                warnings.append(f"لم يتم حل parameter {param} للمسار {route_path}.")
                return None, warnings
            resolved = re.sub(rf":{re.escape(param)}\b", str(value), resolved)
            resolved = resolved.replace("{" + param + "}", str(value))
            resolved = resolved.replace("[" + param + "]", str(value))
            resolved = resolved.replace("$" + param, str(value))
        return normalize_route(resolved), warnings

    def infer_seed_value(self, route_path: str, param: str) -> Optional[str]:
        if param in GENERIC_PARAM_DEFAULTS:
            return GENERIC_PARAM_DEFAULTS[param]
        route_lower = route_path.lower()
        if param == "ownerEntityId":
            return self.seed_ids.get("ownerEntityId") or self.seed_ids.get("projectId")
        if param == "projectId":
            return self.seed_ids.get("projectId")
        if param == "statementId":
            return self.seed_ids.get("contractBudgetStatementId")
        if param == "id":
            for needle, _, _, seed_key in COLLECTION_PARAM_HINTS:
                if needle in route_lower and self.seed_ids.get(seed_key):
                    return self.seed_ids[seed_key]
        if param.endswith("Id") and self.seed_ids.get(param):
            return self.seed_ids[param]
        return None


def looks_like_id(value: str) -> bool:
    return bool(re.fullmatch(r"[a-fA-F0-9]{24}", value or ""))


def route_to_regex(path: str) -> re.Pattern[str]:
    pieces = []
    for part in normalize_route(path).strip("/").split("/"):
        if part.startswith(":"):
            pieces.append(rf"(?P<{part[1:]}>[^/]+)")
        else:
            pieces.append(re.escape(part))
    return re.compile("^/" + "/".join(pieces) + "$")


def match_route_params(route_pattern: str, actual_path: str) -> Dict[str, str]:
    if not route_params(route_pattern):
        return {}
    match = route_to_regex(route_pattern).match(normalize_route(actual_path))
    return match.groupdict() if match else {}


def iter_json_ids(payload: Any, parent_key: str = "") -> Iterable[Tuple[str, str]]:
    if isinstance(payload, dict):
        for key, value in payload.items():
            if key in {"_id", "id"} or key.endswith("Id"):
                if isinstance(value, (str, int)):
                    yield key, str(value)
            yield from iter_json_ids(value, key)
    elif isinstance(payload, list):
        for item in payload:
            yield from iter_json_ids(item, parent_key)


class MongoDocsSeeder:
    def __init__(self, db_url: str, report_path: Path) -> None:
        self.db_url = db_url
        self.report_path = report_path
        self.client = None
        self.db = None
        self.ObjectId = None
        self.ids: Dict[str, str] = {}
        self.created: List[Dict[str, str]] = []

    def connect(self) -> None:
        try:
            from pymongo import MongoClient
            from bson import ObjectId
        except ImportError as exc:
            raise RuntimeError("pymongo is required for seed data. Run docs:pages:setup first.") from exc
        self.ObjectId = ObjectId
        self.client = MongoClient(self.db_url)
        self.db = self.client.get_default_database()
        if self.db is None:
            raise RuntimeError("Mongo URL must include a database name, e.g. mongodb://localhost:27017/System_All")

    def oid(self) -> Any:
        return self.ObjectId()

    def insert(self, collection: str, key: str, document: Dict[str, Any]) -> str:
        now = datetime.now(timezone.utc)
        document.setdefault("_id", self.oid())
        document["docsSeed"] = True
        document["createdByDocsGenerator"] = DOCS_MARKER
        document.setdefault("createdAt", now)
        document.setdefault("updatedAt", now)
        self.db[collection].insert_one(document)
        value = str(document["_id"])
        self.ids[key] = value
        self.created.append({"collection": collection, "id": value, "key": key})
        return value

    def seed(self) -> Dict[str, str]:
        if self.db is None:
            self.connect()
        self.cleanup(write_report=False)

        unit_id = self.oid()
        user_id = self.oid()
        company_id = self.oid()
        project_id = self.oid()
        boq_id = self.oid()
        branch_id = self.oid()
        contract_id = self.oid()
        procurement_id = self.oid()
        subprocurement_id = self.oid()
        extract_id = self.oid()
        auth_request_id = self.oid()
        material_transaction_id = self.oid()
        incoming_id = self.oid()
        outgoing_id = self.oid()
        panel_id = self.oid()
        task_id = self.oid()
        statement_id = self.oid()

        self.insert("organizationalunits", "organizationalUnitId", {
            "_id": unit_id,
            "name": "[DOCS-SEED] وحدة توثيق",
            "code": "DOCS-UNIT",
            "path": [unit_id],
            "isDeleted": False,
        })
        self.insert("users", "userId", {
            "_id": user_id,
            "fullNameArabic": "[DOCS-SEED] مستخدم التوثيق",
            "fullNameEnglish": "Docs Generator User",
            "username": f"docs_generator_{int(time.time())}",
            "password": "DOCS_SEED_NO_LOGIN",
            "role": "SUPER_ADMIN",
            "permissions": [],
            "workflowRoles": [],
            "uiPermissions": {"version": 1, "grants": {}},
            "isDeleted": False,
        })
        self.insert("companies", "companyId", {
            "_id": company_id,
            "companyCode": "DOCS-COMP",
            "companyName": "[DOCS-SEED] شركة التوثيق",
            "companyCategory": "الأولى",
            "companyActivity": "مقاولات عامة",
            "ownerName": "مولد التوثيق",
            "phones": ["01000000000"],
            "email": "docs-seed@example.local",
            "deleted": False,
            "isDeleted": False,
        })
        self.insert("projects", "projectId", {
            "_id": project_id,
            "name": "[DOCS-SEED] مشروع التوثيق",
            "code": "DOCS-PRJ",
            "contractingParty": "MILITARY",
            "status": "ONGOING",
            "startDate": datetime.now(timezone.utc),
            "location": "موقع توثيق مؤقت",
            "coordinates": [{"e": 30.0, "n": 30.0}, {"e": 31.0, "n": 30.0}, {"e": 30.5, "n": 31.0}],
            "landArea": 1000,
            "estimatedCost": {"value": 1000000, "file": "docs-seed.pdf"},
            "securityApprovalFile": "docs-seed.pdf",
            "createdBy": user_id,
            "organizationalUnit": [unit_id],
            "isDeleted": False,
            "isBulkImport": True,
            "currentValue": 1000000,
        })
        workflow = {
            "currentStage": "BATTALION_REGISTRATION",
            "currentSubStatus": "مراجعة",
            "assignments": [
                {
                    "stage": "BRANCH_HEAD_ASSIGNMENT",
                    "routeStage": "BRANCH_HEAD_ASSIGNMENT",
                    "branchKey": "general",
                    "branchName": "فرع عام",
                    "specialization": "GENERAL",
                    "assignedTo": user_id,
                    "assignedToId": str(user_id),
                    "assignedToName": "[DOCS-SEED] مستخدم التوثيق",
                }
            ],
            "specializationReviews": [],
            "attachments": [],
            "stageLogs": [],
        }
        self.insert("billofquantities", "billOfQuantitieId", {
            "_id": boq_id,
            "project": project_id,
            "company": company_id,
            "name": "[DOCS-SEED] مقايسة التوثيق",
            "classification": "متكاملة",
            "disciplines": [{"type": "GENERAL", "amount": 100000}],
            "projectDuration": 12,
            "area": 500,
            "pricePerMeter": 2000,
            "steelPrice": 40000,
            "cementPrice": 3000,
            "completionPercentage": 35,
            "consultantValue": 90000,
            "managementValue": 100000,
            "boqCode": "DOCS-BOQ",
            "boqNumber": "DOCS-PRJ-DOCS-BOQ",
            "workflow": workflow,
            "status": "REVIEW",
            "isDeleted": False,
        })
        self.insert("boqbranches", "boqBranchId", {
            "_id": branch_id,
            "billOfQuantities": boq_id,
            "name": "[DOCS-SEED] فرع مقايسة",
            "branchCode": "DOCS-BR",
            "disciplines": [{"type": "GENERAL", "amount": 50000}],
            "projectDuration": 12,
            "area": 500,
            "steelPrice": 40000,
            "cementPrice": 3000,
            "completionPercentage": 30,
            "status": "REVIEW",
            "isDeleted": False,
        })
        self.insert("contracts", "contractId", {
            "_id": contract_id,
            "billOfQuantities": boq_id,
            "project": project_id,
            "company": company_id,
            "contractDate": datetime.now(timezone.utc),
            "contractName": "[DOCS-SEED] عقد التوثيق",
            "contractValue": 750000,
            "remainingValue": 750000,
            "status": "REVIEW",
            "isDeleted": False,
        })
        procurement_doc = {
            "project": project_id,
            "company": company_id,
            "createdBy": user_id,
            "procurementType": "توريد",
            "mainprocurementType": "خامات",
            "name": "[DOCS-SEED] أمر توريد",
            "quantity": 10,
            "category": "عام",
            "value": 10000,
            "status": "REVIEW",
            "isDeleted": False,
        }
        self.insert("procurements", "procurementId", {"_id": procurement_id, **procurement_doc})
        self.insert("subprocurements", "subprocurementId", {"_id": subprocurement_id, **procurement_doc, "name": "[DOCS-SEED] طلب تدبير"})
        self.insert("extractadvances", "extractAdvanceId", {
            "_id": extract_id,
            "project": project_id,
            "company": company_id,
            "contract": contract_id,
            "billOfQuantities": boq_id,
            "previousDisbursed": 0,
            "extractType": "جاري",
            "paymentNumber": "DOCS-1",
            "extractValue": 50000,
            "netExtract": 50000,
            "status": "REVIEW",
            "isDeleted": False,
        })
        self.insert("authenticationrequests", "authenticationRequestId", {
            "_id": auth_request_id,
            "projectName": project_id,
            "itemName": "[DOCS-SEED] طلب تصديق",
            "approvedQuantity": 20,
            "disbursedQuantity": 0,
            "ironQuantity": 10,
            "status": "REVIEW",
            "isDeleted": False,
        })
        self.insert("materialtypes", "materialTypeId", {
            "name": "[DOCS-SEED] خامة توثيق",
            "category": "custom",
            "isCustom": True,
            "isDeleted": False,
            "createdBy": user_id,
        })
        self.insert("materialtransactions", "materialTransactionId", {
            "_id": material_transaction_id,
            "transactionType": "تحويل داخلي",
            "project": project_id,
            "company": company_id,
            "createdBy": user_id,
            "materialType": "متنوع",
            "quantity": 10,
            "unit": "وحدة",
            "value": 1000,
            "status": "pending",
            "isDeleted": False,
        })
        self.insert("incomingletters", "incomingLetterId", {
            "_id": incoming_id,
            "registrationNumber": "DOCS-IN-1",
            "registrationType": "مكتب فني",
            "projectId": project_id,
            "subject": "[DOCS-SEED] خطاب وارد",
            "createdBy": user_id,
            "isDeleted": False,
        })
        self.insert("outgoingletters", "outgoingLetterId", {
            "_id": outgoing_id,
            "registrationNumber": "DOCS-OUT-1",
            "projectId": project_id,
            "filePDF": "docs-seed.pdf",
            "fileWord": "docs-seed.docx",
            "subject": "[DOCS-SEED] خطاب صادر",
            "createdBy": user_id,
            "isDeleted": False,
        })
        self.insert("panels", "panelId", {
            "_id": panel_id,
            "project": project_id,
            "itemsCount": 1,
            "v1": [{"title": "[DOCS-SEED] لوحة", "count": 1, "files": []}],
            "createdBy": user_id,
            "isDeleted": False,
        })
        self.insert("taskworkflows", "taskWorkflowId", {
            "_id": task_id,
            "title": "[DOCS-SEED] مهمة توثيق",
            "name": "[DOCS-SEED] مهمة توثيق",
            "officeKey": "publishing",
            "currentStepOrder": 1,
            "status": "pending",
            "createdBy": user_id,
            "isDeleted": False,
        })
        self.insert("contractbudgetstatements", "contractBudgetStatementId", {
            "_id": statement_id,
            "project": project_id,
            "projectName": "[DOCS-SEED] مشروع التوثيق",
            "projectCode": "DOCS-PRJ",
            "createdBy": user_id,
            "isDeleted": False,
        })

        self.ids["id"] = self.ids["projectId"]
        self.ids["defaults"] = "see route params"
        self.write_report("seeded")
        return self.ids

    def cleanup(self, write_report: bool = True) -> Dict[str, int]:
        if self.db is None:
            self.connect()
        deleted: Dict[str, int] = {}
        marker_query = {
            "$or": [
                {"docsSeed": True},
                {"createdByDocsGenerator": DOCS_MARKER},
                {"createdBy": DOCS_MARKER},
                {"name": {"$regex": r"^\[DOCS-SEED\]"}},
                {"companyName": {"$regex": r"^\[DOCS-SEED\]"}},
                {"fullNameArabic": {"$regex": r"^\[DOCS-SEED\]"}},
            ]
        }
        for collection in reversed(KNOWN_SEED_COLLECTIONS):
            result = self.db[collection].delete_many(marker_query)
            if result.deleted_count:
                deleted[collection] = result.deleted_count
        if write_report:
            self.write_report("cleanup", {"deleted": deleted})
        return deleted

    def write_report(self, status: str, extra: Optional[Dict[str, Any]] = None) -> None:
        payload = {
            "status": status,
            "marker": DOCS_MARKER,
            "created": self.created,
            "ids": {k: v for k, v in self.ids.items() if k != "defaults"},
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }
        if extra:
            payload.update(extra)
        write_json(self.report_path, payload)


def load_env_values(env_path: Path) -> Dict[str, str]:
    values: Dict[str, str] = {}
    if not env_path.exists():
        return values
    for line in read_text(env_path).splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        values[key.strip()] = value.strip().strip('"').strip("'")
    return values


def b64url(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def generate_jwt(secret: str, user_id: str) -> str:
    now = int(time.time())
    header = {"alg": "HS256", "typ": "JWT"}
    payload = {
        "id": user_id,
        "role": "SUPER_ADMIN",
        "permissions": [],
        "workflowRoles": [],
        "iat": now,
        "exp": now + 24 * 60 * 60,
    }
    signing_input = ".".join([
        b64url(json.dumps(header, separators=(",", ":")).encode("utf-8")),
        b64url(json.dumps(payload, separators=(",", ":")).encode("utf-8")),
    ])
    signature = hmac.new(secret.encode("utf-8"), signing_input.encode("ascii"), hashlib.sha256).digest()
    return f"{signing_input}.{b64url(signature)}"


def wait_for_http(url: str, timeout: int = 60) -> bool:
    try:
        import requests
    except ImportError:
        raise RuntimeError("requests is required. Run docs:pages:setup first.")
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            response = requests.get(url, timeout=3)
            if response.status_code < 500:
                return True
        except requests.RequestException:
            time.sleep(1)
    return False


class FrontendServer:
    def __init__(self, frontend_root: Path, base_url: str, api_base_url: str) -> None:
        self.frontend_root = frontend_root
        self.base_url = base_url
        self.api_base_url = api_base_url
        self.process: Optional[subprocess.Popen[str]] = None

    def __enter__(self) -> "FrontendServer":
        if wait_for_http(self.base_url, timeout=3):
            return self
        parsed_base_url = urlparse(self.base_url)
        vite_port = parsed_base_url.port or 5173
        command: Any = ["npm", "run", "dev", "--", "--host", "127.0.0.1", "--port", str(vite_port)]
        if os.name == "nt":
            command = f"npm run dev -- --host 127.0.0.1 --port {vite_port}"
        env = os.environ.copy()
        env.setdefault("VITE_API_BASE_URL", self.api_base_url)
        env.setdefault("VITE_API_URL", self.api_base_url.removesuffix("/api"))
        self.process = subprocess.Popen(
            command,
            cwd=str(self.frontend_root),
            env=env,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
            shell=os.name == "nt",
        )
        if not wait_for_http(self.base_url, timeout=90):
            raise RuntimeError("Frontend dev server did not become ready. Run npm install/docs:pages:setup first.")
        return self

    def __exit__(self, exc_type, exc, tb) -> None:
        if not self.process:
            return
        if os.name == "nt":
            self.process.send_signal(signal.CTRL_BREAK_EVENT if hasattr(signal, "CTRL_BREAK_EVENT") else signal.SIGTERM)
        else:
            self.process.terminate()
        try:
            self.process.wait(timeout=10)
        except subprocess.TimeoutExpired:
            self.process.kill()


async def collect_response_ids(response: Any, resolver: RouteParamResolver) -> None:
    try:
        if "/api/" not in response.url:
            return
        if response.request.method.upper() != "GET":
            return
        content_type = response.headers.get("content-type", "")
        if "application/json" not in content_type:
            return
        payload = await response.json()
        resolver.add_discovered_json(payload)
    except Exception:
        return


def mock_user_payload() -> Dict[str, Any]:
    return {
        "_id": MOCK_ROUTE_PARAM_DEFAULTS["userId"],
        "id": MOCK_ROUTE_PARAM_DEFAULTS["userId"],
        "username": "docs_generator",
        "fullNameArabic": "[DOCS-MOCK] مستخدم التوثيق",
        "fullNameEnglish": "Docs Generator User",
        "role": "SUPER_ADMIN",
        "permissions": ["*"],
        "workflowRoles": [],
        "uiPermissions": {"version": 1, "grants": {}},
    }


def mock_record_for_path(path: str) -> Dict[str, Any]:
    path_lower = path.lower()
    record = {
        "_id": MOCK_OBJECT_ID,
        "id": MOCK_OBJECT_ID,
        "name": "[DOCS-MOCK] سجل توثيق",
        "title": "[DOCS-MOCK] شاشة توثيق",
        "status": "REVIEW",
        "createdAt": datetime.now(timezone.utc).isoformat(),
        "updatedAt": datetime.now(timezone.utc).isoformat(),
        "project": MOCK_ROUTE_PARAM_DEFAULTS["projectId"],
        "company": MOCK_ROUTE_PARAM_DEFAULTS["companyId"],
        "contract": MOCK_ROUTE_PARAM_DEFAULTS["contractId"],
        "projectName": "[DOCS-MOCK] مشروع التوثيق",
        "companyName": "[DOCS-MOCK] شركة التوثيق",
        "contractName": "[DOCS-MOCK] عقد التوثيق",
        "value": 100000,
        "amount": 100000,
        "quantity": 10,
        "isDeleted": False,
    }
    if "user" in path_lower or "auth/me" in path_lower:
        record.update(mock_user_payload())
    if "companies" in path_lower:
        record.update({"_id": MOCK_ROUTE_PARAM_DEFAULTS["companyId"], "companyName": "[DOCS-MOCK] شركة التوثيق", "companyCode": "DOCS-COMP"})
    if "projects" in path_lower:
        record.update({"_id": MOCK_ROUTE_PARAM_DEFAULTS["projectId"], "name": "[DOCS-MOCK] مشروع التوثيق", "code": "DOCS-PRJ"})
    if "contracts" in path_lower:
        record.update({"_id": MOCK_ROUTE_PARAM_DEFAULTS["contractId"], "contractName": "[DOCS-MOCK] عقد التوثيق", "contractValue": 750000})
    if "incoming-letters" in path_lower:
        record.update({"_id": MOCK_ROUTE_PARAM_DEFAULTS["incomingLetterId"], "letterNumber": "DOCS-IN-1", "subject": "[DOCS-MOCK] خطاب وارد"})
    if "outgoing-letters" in path_lower:
        record.update({"_id": MOCK_ROUTE_PARAM_DEFAULTS["outgoingLetterId"], "letterNumber": "DOCS-OUT-1", "subject": "[DOCS-MOCK] خطاب صادر"})
    return record


async def install_mock_api(context: Any, resolver: RouteParamResolver) -> None:
    resolver.add_discovered_json({"defaults": MOCK_ROUTE_PARAM_DEFAULTS, "id": MOCK_OBJECT_ID})

    async def handler(route: Any) -> None:
        request = route.request
        parsed = urlparse(request.url)
        path = parsed.path
        if not path.startswith("/api/"):
            await route.fallback()
            return
        method = request.method.upper()
        record = mock_record_for_path(path)

        if path.endswith("/api/auth/me"):
            payload: Dict[str, Any] = {"success": True, "status": "success", "data": mock_user_payload()}
        elif "/filter/" in path or path.endswith("/options") or path.endswith("/lookup"):
            payload = {"success": True, "status": "success", "data": ["[DOCS-MOCK] خيار توثيق"]}
        elif method in {"POST", "PUT", "PATCH", "DELETE"}:
            payload = {"success": True, "status": "success", "data": record, "message": "DOCS_MOCK_OK"}
        else:
            docs = [record]
            payload = {
                "success": True,
                "status": "success",
                "results": 1,
                "data": {
                    **record,
                    "docs": docs,
                    "items": docs,
                    "results": docs,
                    "data": docs,
                    "totalDocs": 1,
                    "totalPages": 1,
                    "page": 1,
                    "limit": 10,
                    "hasNextPage": False,
                    "hasPrevPage": False,
                },
                "docs": docs,
                "items": docs,
                "totalDocs": 1,
                "totalPages": 1,
                "page": 1,
                "limit": 10,
            }

        await route.fulfill(
            status=200,
            content_type="application/json; charset=utf-8",
            body=json.dumps(payload, ensure_ascii=False),
        )

    await context.route("**/api/**", handler)


async def page_validation(page: Any, expected_path: str) -> Tuple[bool, str]:
    data = await page.evaluate(
        """(expectedPath) => {
          const text = (document.body && document.body.innerText || '').replace(/\\s+/g, ' ').trim();
          const root = document.querySelector('#root') || document.querySelector('#app') || document.body;
          const lower = text.toLowerCase();
          const path = window.location.pathname;
          const isLoginRedirect = expectedPath !== '/login' && path.includes('/login');
          const loading = /جاري التحميل|loading|spinner|انتظار/.test(text) && text.length < 180;
          const forbidden = /forbidden|403|غير مصرح|غير مسموح/.test(lower);
          const routeNotFoundCopy = /لا\\s+يوجد\\s+صفحة\\s+بهذا\\s+الرابط|يرجى\\s+التحقق\\s+من\\s+الرابط|page\\s+not\\s+found|route\\s+not\\s+found/i.test(text);
          const compact404Page = /(^|\\s)404(\\s|$)/.test(text) && text.length < 800;
          const notFound = routeNotFoundCopy || compact404Page;
          return {
            textLength: text.length,
            childCount: root ? root.children.length : 0,
            isLoginRedirect,
            loading,
            forbidden,
            notFound,
            path
          };
        }""",
        expected_path,
    )
    if data["isLoginRedirect"]:
        return False, "رجعت الصفحة إلى Login؛ token غير موجود أو غير صالح."
    if data["loading"]:
        return False, "الصفحة ما زالت في حالة Loading."
    if data["forbidden"]:
        return False, "الصفحة تعرض Forbidden."
    if data["notFound"]:
        return False, "الصفحة تعرض Not Found/404."
    if data["textLength"] < 20 or data["childCount"] < 1:
        return False, "الصفحة فارغة أو بلا نص كاف."
    return True, "ok"


async def wait_page_ready(page: Any) -> None:
    try:
        await page.wait_for_load_state("networkidle", timeout=15000)
    except Exception:
        pass
    try:
        await page.wait_for_function(
            """() => {
              const text = (document.body?.innerText || '').replace(/\\s+/g, ' ').trim();
              const root = document.querySelector('#root') || document.querySelector('#app') || document.body;
              const loading = /جاري التحميل|loading|spinner|انتظار/i.test(text) && text.length < 180;
              return !loading && root && root.children.length > 0 && text.length >= 20;
            }""",
            timeout=15000,
        )
    except Exception:
        pass


async def capture_subscreens(page: Any, route: RouteDoc, screenshots_dir: Path, base_slug: str) -> List[ScreenshotResult]:
    results: List[ScreenshotResult] = []
    tab_labels = route.features.tabs[:8]
    for idx, label in enumerate(tab_labels, start=1):
        try:
            await page.get_by_text(label, exact=False).first.click(timeout=3000)
            await wait_page_ready(page)
            ok, message = await page_validation(page, page.url)
            if not ok:
                results.append(ScreenshotResult(route.path, page.url, None, "skipped", f"Tab {label}: {message}"))
                continue
            path = screenshots_dir / f"{base_slug}-tab-{idx}-{slugify(label)}.png"
            await page.screenshot(path=str(path), full_page=True)
            results.append(ScreenshotResult(route.path, page.url, str(path), "captured", f"Tab: {label}"))
        except Exception as exc:
            results.append(ScreenshotResult(route.path, page.url, None, "skipped", f"تعذر فتح Tab {label}: {exc}"))

    modal_triggers = list(dict.fromkeys(route.features.modals + ["إضافة", "جديد", "المرفقات", "اعتماد", "رفض", "حذف"]))[:8]
    for idx, label in enumerate(modal_triggers, start=1):
        try:
            await page.get_by_role("button", name=re.compile(re.escape(label))).first.click(timeout=2500)
            await page.wait_for_timeout(600)
            modal_visible = await page.locator("[role='dialog'], .fixed, .modal").count()
            if modal_visible < 1:
                continue
            ok, message = await page_validation(page, page.url)
            if not ok:
                results.append(ScreenshotResult(route.path, page.url, None, "skipped", f"Modal {label}: {message}"))
                continue
            path = screenshots_dir / f"{base_slug}-modal-{idx}-{slugify(label)}.png"
            await page.screenshot(path=str(path), full_page=True)
            results.append(ScreenshotResult(route.path, page.url, str(path), "captured", f"Modal/Dialog: {label}"))
            try:
                await page.keyboard.press("Escape")
            except Exception:
                pass
        except Exception:
            continue
    return results


async def capture_screenshots_async(
    routes: Sequence[RouteDoc],
    resolver: RouteParamResolver,
    base_url: str,
    screenshots_dir: Path,
    auth_token: Optional[str],
    strict: bool,
    mock_api: bool = False,
) -> List[ScreenshotResult]:
    try:
        from playwright.async_api import async_playwright
    except ImportError as exc:
        raise RuntimeError("playwright is required. Run docs:pages:setup first.") from exc

    screenshots_dir.mkdir(parents=True, exist_ok=True)
    results: List[ScreenshotResult] = []
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await browser.new_context(
            viewport={"width": 1440, "height": 1000},
            locale="ar-EG",
            device_scale_factor=1,
        )
        if mock_api:
            await install_mock_api(context, resolver)
            auth_token = auth_token or "DOCS_MOCK_TOKEN"
        if auth_token:
            token_script = f"window.localStorage.setItem('token', {json.dumps(auth_token)}); window.localStorage.setItem('theme','light');"
            await context.add_init_script(token_script)
        page = await context.new_page()
        page.on("response", lambda response: asyncio.create_task(collect_response_ids(response, resolver)))

        static_first = sorted(routes, key=lambda r: (bool(r.params), r.path))
        for route in static_first:
            if route.path == "/*":
                continue
            resolved_path, warnings = resolver.resolve(route.path)
            if warnings:
                route.warnings.extend(warnings)
            if not resolved_path:
                results.append(ScreenshotResult(route.path, "", None, "skipped", "لم يتم حل parameters للمسار."))
                continue
            url = base_url.rstrip("/") + resolved_path
            try:
                await page.goto(url, wait_until="domcontentloaded", timeout=45000)
                await wait_page_ready(page)
                hrefs = await page.evaluate(
                    """() => Array.from(document.querySelectorAll('a[href]')).map(a => a.getAttribute('href')).filter(Boolean)"""
                )
                for href in hrefs:
                    resolver.add_discovered_href(href, routes)
                ok, message = await page_validation(page, resolved_path)
                if not ok:
                    results.append(ScreenshotResult(route.path, resolved_path, None, "failed", message))
                    continue
                file_name = f"{len(results)+1:03d}-{slugify(resolved_path)}.png"
                path = screenshots_dir / file_name
                await page.screenshot(path=str(path), full_page=True)
                route.screenshot = str(path)
                results.append(ScreenshotResult(route.path, resolved_path, str(path), "captured"))
                results.extend(await capture_subscreens(page, route, screenshots_dir, slugify(resolved_path)))
            except Exception as exc:
                results.append(ScreenshotResult(route.path, resolved_path, None, "failed", str(exc)))

        await context.close()
        await browser.close()

    missing = [r for r in results if r.status != "captured"]
    if strict and missing:
        sample = "\n".join(f"- {item.route_path}: {item.message}" for item in missing[:20])
        raise RuntimeError(f"strict-screenshots failed; missing/invalid screenshots:\n{sample}")
    return results


def set_paragraph_rtl(paragraph: Any) -> None:
    from docx.enum.text import WD_ALIGN_PARAGRAPH
    from docx.oxml import OxmlElement
    from docx.oxml.ns import qn

    paragraph.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    p_pr = paragraph._p.get_or_add_pPr()
    if p_pr.find(qn("w:bidi")) is None:
        p_pr.append(OxmlElement("w:bidi"))


def set_run_rtl(run: Any, font_name: str = "Calibri") -> None:
    from docx.oxml import OxmlElement
    from docx.oxml.ns import qn

    run.font.name = font_name
    r_pr = run._element.get_or_add_rPr()
    r_fonts = r_pr.rFonts
    if r_fonts is None:
        r_fonts = OxmlElement("w:rFonts")
        r_pr.append(r_fonts)
    r_fonts.set(qn("w:ascii"), font_name)
    r_fonts.set(qn("w:hAnsi"), font_name)
    r_fonts.set(qn("w:cs"), "Arial")
    if r_pr.find(qn("w:rtl")) is None:
        r_pr.append(OxmlElement("w:rtl"))


def shade_cell(cell: Any, fill: str) -> None:
    from docx.oxml import OxmlElement
    from docx.oxml.ns import qn

    tc_pr = cell._tc.get_or_add_tcPr()
    shd = tc_pr.find(qn("w:shd"))
    if shd is None:
        shd = OxmlElement("w:shd")
        tc_pr.append(shd)
    shd.set(qn("w:fill"), fill)


def add_rtl_paragraph(doc: Any, text: str = "", style: Optional[str] = None, bold: bool = False) -> Any:
    paragraph = doc.add_paragraph(style=style)
    set_paragraph_rtl(paragraph)
    if text:
        run = paragraph.add_run(text)
        run.bold = bold
        set_run_rtl(run)
    return paragraph


def add_rtl_heading(doc: Any, text: str, level: int) -> Any:
    paragraph = doc.add_heading(level=level)
    set_paragraph_rtl(paragraph)
    run = paragraph.add_run(text)
    run.bold = True
    set_run_rtl(run)
    return paragraph


def add_rtl_table(doc: Any, headers: Sequence[str], rows: Sequence[Sequence[str]]) -> Any:
    table = doc.add_table(rows=1, cols=len(headers))
    table.style = "Table Grid"
    table.autofit = False
    header_cells = table.rows[0].cells
    for idx, header in enumerate(headers):
        shade_cell(header_cells[idx], "E8EEF5")
        p = header_cells[idx].paragraphs[0]
        set_paragraph_rtl(p)
        r = p.add_run(header)
        r.bold = True
        set_run_rtl(r)
    for row in rows:
        cells = table.add_row().cells
        for idx, value in enumerate(row):
            p = cells[idx].paragraphs[0]
            set_paragraph_rtl(p)
            r = p.add_run(str(value or ""))
            set_run_rtl(r)
    return table


def add_toc(doc: Any) -> None:
    from docx.oxml import OxmlElement
    from docx.oxml.ns import qn

    p = doc.add_paragraph()
    set_paragraph_rtl(p)
    run = p.add_run()
    fld_char = OxmlElement("w:fldChar")
    fld_char.set(qn("w:fldCharType"), "begin")
    instr_text = OxmlElement("w:instrText")
    instr_text.set(qn("xml:space"), "preserve")
    instr_text.text = 'TOC \\o "1-3" \\h \\z \\u'
    fld_char2 = OxmlElement("w:fldChar")
    fld_char2.set(qn("w:fldCharType"), "separate")
    text = OxmlElement("w:t")
    text.text = "اضغط بزر الفأرة الأيمن ثم Update Field لتحديث الفهرس في Word."
    fld_char3 = OxmlElement("w:fldChar")
    fld_char3.set(qn("w:fldCharType"), "end")
    run._r.append(fld_char)
    run._r.append(instr_text)
    run._r.append(fld_char2)
    run._r.append(text)
    run._r.append(fld_char3)


def configure_document(doc: Any) -> None:
    from docx.shared import Inches, Pt, RGBColor

    section = doc.sections[0]
    section.top_margin = Inches(1)
    section.bottom_margin = Inches(1)
    section.left_margin = Inches(1)
    section.right_margin = Inches(1)
    section.header_distance = Inches(0.492)
    section.footer_distance = Inches(0.492)

    styles = doc.styles
    for style_name, size, color, before, after in [
        ("Normal", 11, "000000", 0, 6),
        ("Heading 1", 16, "2E74B5", 18, 10),
        ("Heading 2", 13, "2E74B5", 14, 7),
        ("Heading 3", 12, "1F4D78", 10, 5),
    ]:
        style = styles[style_name]
        style.font.name = "Calibri"
        style.font.size = Pt(size)
        style.font.color.rgb = RGBColor.from_string(color)
        style.paragraph_format.space_before = Pt(before)
        style.paragraph_format.space_after = Pt(after)
        style.paragraph_format.line_spacing = 1.25


def create_word_doc(
    output_path: Path,
    routes: Sequence[RouteDoc],
    menu: Sequence[MenuItem],
    stack: Dict[str, str],
    screenshots_dir: Path,
    screenshot_results: Sequence[ScreenshotResult],
    strict_screenshots: bool = False,
) -> None:
    try:
        from docx import Document
        from docx.shared import Inches, Pt
    except ImportError as exc:
        raise RuntimeError("python-docx is required. Run docs:pages:setup first.") from exc

    doc = Document()
    configure_document(doc)

    now = datetime.now().strftime("%Y-%m-%d")
    add_rtl_heading(doc, f"{PROJECT_DISPLAY_NAME} - توثيق الصفحات", 0)
    add_rtl_paragraph(doc, f"تاريخ التوثيق: {now}", bold=True)
    add_rtl_paragraph(doc, f"نسخة الواجهة: {stack.get('frontend_version', 'غير محدد')}")
    add_rtl_paragraph(doc, f"نسخة الخلفية: {stack.get('backend_version', 'غير محدد')}")
    add_rtl_paragraph(doc, f"اسم الملف: {output_path.name}")
    add_rtl_paragraph(doc, "اللغة: العربية")
    add_rtl_paragraph(doc, "الاتجاه: RTL")
    doc.add_page_break()

    add_rtl_heading(doc, "فهرس المحتويات", 1)
    add_toc(doc)
    doc.add_page_break()

    add_rtl_heading(doc, "ملخص تقني", 1)
    add_rtl_table(
        doc,
        ["البند", "القيمة"],
        [
            ["نوع الواجهة", stack.get("frontend", "")],
            ["Router", stack.get("router", "")],
            ["نوع الخلفية", stack.get("backend", "")],
            ["قاعدة البيانات", stack.get("database", "")],
            ["حفظ token", "localStorage باسم token، ويرسل كـ Bearer في Authorization"],
            ["مجلد Screenshots", str(screenshots_dir)],
        ],
    )

    screenshot_by_route = {item.route_path: item.screenshot for item in screenshot_results if item.screenshot and not item.message}
    screenshots_by_route: Dict[str, List[ScreenshotResult]] = {}
    for item in screenshot_results:
        if item.screenshot and item.status == "captured":
            screenshots_by_route.setdefault(item.route_path, []).append(item)

    def first_screenshot(route_path: str, message: str) -> Optional[str]:
        for item in screenshots_by_route.get(route_path, []):
            if item.message == message and item.screenshot and Path(item.screenshot).exists():
                return item.screenshot
        return None

    for route in routes:
        if not route.screenshot and screenshot_by_route.get(route.path):
            route.screenshot = screenshot_by_route[route.path]

    routes_by_section: Dict[str, List[RouteDoc]] = {}
    menu_order = {item.path: item.order for item in menu}
    for route in routes:
        if route.route_type != "Page" and route.parent_path in {r.path for r in routes}:
            continue
        routes_by_section.setdefault(route.section, []).append(route)

    def route_sort(route: RouteDoc) -> Tuple[int, str]:
        return (menu_order.get(route.path, menu_order.get(route.parent_path, 9999)), route.path)

    all_route_paths = {route.path for section_routes in routes_by_section.values() for route in section_routes}
    for route in routes:
        if route.path not in all_route_paths and route.parent_path not in all_route_paths and route.path not in {"/login", "/*"}:
            routes_by_section.setdefault("مسارات إضافية", []).append(route)

    route_lookup = {route.path: route for route in routes}
    for section, section_routes in routes_by_section.items():
        add_rtl_heading(doc, section, 1)
        for route in sorted(section_routes, key=route_sort):
            add_rtl_heading(doc, route.title, 2)
            add_rtl_paragraph(doc, f"المسار: {route.path}")
            add_rtl_paragraph(doc, f"نوع الشاشة: {route.route_type}")
            add_rtl_paragraph(doc, f"طريقة الوصول: {route.access}")
            add_rtl_paragraph(doc, "الصفحة محمية وتحتاج تسجيل دخول أو Token صالح." if route.protected else "صفحة عامة لا تحتاج تسجيل دخول.")
            if route.permissions:
                add_rtl_paragraph(doc, f"قيود الصلاحيات: {route.permissions}")
            add_rtl_paragraph(
                doc,
                f"وصف الصفحة: تعرض شاشة {route.title} وتوفر للمستخدم إجراءات مرتبطة بالمسار ومكوّن {route.component or 'غير محدد'}.",
            )
            add_rtl_paragraph(doc, "الإجراءات المتاحة: " + "، ".join(infer_actions(route)))
            add_rtl_heading(doc, "عناصر الصفحة", 3)
            add_rtl_table(doc, ["اسم العنصر", "وظيفته", "تفاصيل التفاعل", "القيود أو الشروط"], element_rows(route))

            tables = table_summary(route)
            if tables:
                add_rtl_heading(doc, "الجداول", 3)
                add_rtl_table(doc, ["اسم الجدول", "الأعمدة", "وظيفة الأعمدة", "عمود الإجراءات", "Pagination", "Filters"], tables)

            add_rtl_heading(doc, "Screenshot", 3)
            if route.screenshot and Path(route.screenshot).exists():
                doc.add_picture(route.screenshot, width=Inches(6.2))
                doc.paragraphs[-1].alignment = 1
            else:
                if strict_screenshots:
                    raise RuntimeError(f"Missing screenshot for {route.path}")
                add_rtl_paragraph(doc, "لم يتم إدراج Screenshot لأن الالتقاط لم يُشغّل أو فشل التحقق من الصفحة.")
            for warning in route.warnings:
                add_rtl_paragraph(doc, f"تحذير: {warning}")

            subscreens = route_subscreens(route, routes)
            subscreens.extend([route_lookup[p] for p in [] if p in route_lookup])
            for sub in subscreens:
                add_rtl_heading(doc, sub.title, 3)
                trigger = sub.path if sub.route_type.endswith("page") or sub.route_type == "Dynamic route" else sub.access
                add_rtl_table(
                    doc,
                    ["البند", "القيمة"],
                    [
                        ["اسم الشاشة الفرعية", sub.title],
                        ["نوع الشاشة", sub.route_type],
                        ["الشاشة الأصلية", route.title],
                        ["Route أو Trigger", trigger],
                        ["ما يمكن فعله", "، ".join(infer_actions(sub))],
                    ],
                )
                add_rtl_paragraph(doc, f"وصف الشاشة: شاشة فرعية تابعة لـ {route.title} وتفتح عبر {trigger}.")
                add_rtl_table(doc, ["اسم العنصر", "وظيفته", "تفاصيل التفاعل", "القيود"], element_rows(sub))
                if sub.screenshot and Path(sub.screenshot).exists():
                    doc.add_picture(sub.screenshot, width=Inches(6.2))
                    doc.paragraphs[-1].alignment = 1
                elif strict_screenshots:
                    raise RuntimeError(f"Missing screenshot for subscreen {sub.path}")

            for idx, tab in enumerate(route.features.tabs[:10], start=1):
                add_rtl_heading(doc, f"تبويب: {tab}", 3)
                add_rtl_paragraph(doc, f"نوع الشاشة: Tab. الشاشة الأصلية: {route.title}. Trigger: الضغط على تبويب {tab}.")
                tab_screenshot = first_screenshot(route.path, f"Tab: {tab}")
                if tab_screenshot:
                    doc.add_picture(tab_screenshot, width=Inches(6.2))
                    doc.paragraphs[-1].alignment = 1
            for idx, modal in enumerate(route.features.modals[:8], start=1):
                add_rtl_heading(doc, f"نافذة: {modal}", 3)
                add_rtl_paragraph(doc, f"نوع الشاشة: Modal/Dialog. الشاشة الأصلية: {route.title}. Trigger: زر أو إجراء داخل الصفحة.")
                modal_screenshot = first_screenshot(route.path, f"Modal/Dialog: {modal}")
                if modal_screenshot:
                    doc.add_picture(modal_screenshot, width=Inches(6.2))
                    doc.paragraphs[-1].alignment = 1
            for confirmation in route.features.confirmations:
                add_rtl_heading(doc, confirmation, 3)
                add_rtl_paragraph(doc, f"نوع الشاشة: Confirmation popup. الشاشة الأصلية: {route.title}. Trigger: إجراء يحتاج تأكيدًا مثل الحذف أو الإرسال.")

    add_rtl_heading(doc, "تقرير الالتقاط", 1)
    rows = [[r.route_path, r.resolved_path, r.status, r.message or ""] for r in screenshot_results] or [["-", "-", "not-run", "لم يتم تشغيل التقاط الصور."]]
    add_rtl_table(doc, ["Route", "Resolved URL", "Status", "Message"], rows[:120])
    doc.save(output_path)


def build_docs_model(frontend_root: Path, backend_root: Path) -> Tuple[List[RouteDoc], List[MenuItem], Dict[str, str]]:
    menu = extract_menu(frontend_root)
    routes = extract_routes(frontend_root)
    attach_menu_and_features(routes, menu)
    stack = discover_stack(frontend_root, backend_root)
    return routes, menu, stack


def parse_args(argv: Optional[Sequence[str]] = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Generate Arabic RTL Word documentation for all web app pages.")
    parser.add_argument("--output", type=Path, default=None, help="مسار ملف Word الناتج.")
    parser.add_argument("--screenshots-dir", type=Path, default=Path(DEFAULT_SCREENSHOTS_DIR), help="مجلد حفظ Screenshots.")
    parser.add_argument("--auto-screenshots", action="store_true", help="يشغل الواجهة إن لم تكن تعمل، ثم يلتقط الصور ويولد Word.")
    parser.add_argument("--capture-screenshots", action="store_true", help="يلتقط الصور من تطبيق يعمل مسبقًا.")
    parser.add_argument("--base-url", default=DEFAULT_BASE_URL, help="رابط الواجهة.")
    parser.add_argument("--auth-token", default=os.environ.get("DOCS_AUTH_TOKEN"), help="Token حقيقي. يمكن تمريره عبر DOCS_AUTH_TOKEN.")
    parser.add_argument("--strict-screenshots", action="store_true", help="يفشل إذا نقصت أي صورة مطلوبة.")
    parser.add_argument("--mock-api", action="store_true", help="اختياري للتشغيل بدون API حقيقي؛ لا يضيف صورًا وهمية.")
    parser.add_argument("--route-params-file", type=Path, default=Path("scripts/route-params.local.json"), help="ملف IDs حقيقية للمسارات الديناميكية.")
    parser.add_argument("--route-params-json", default="", help="تمرير IDs مباشرة كـ JSON.")
    parser.add_argument("--seed-missing-data", action="store_true", help="ينشئ Seed Data مؤقتة إذا لم توجد IDs.")
    parser.add_argument("--seed-only", action="store_true", help="ينشئ Seed Data ويطبع IDs ثم يتوقف.")
    parser.add_argument("--cleanup-seed", action="store_true", help="يحذف Seed Data الموسومة فقط.")
    parser.add_argument("--keep-seed-data", action="store_true", help="Debug فقط: لا يحذف Seed Data بعد الانتهاء.")
    parser.add_argument("--db-url", default=os.environ.get("MONGO_URL", ""), help="رابط قاعدة البيانات عند الحاجة لاتصال مباشر.")
    parser.add_argument("--api-base-url", default=os.environ.get("VITE_API_BASE_URL", DEFAULT_API_BASE_URL), help="رابط Backend API.")
    parser.add_argument("--frontend-root", type=Path, default=Path(__file__).resolve().parents[1], help=argparse.SUPPRESS)
    parser.add_argument("--backend-root", type=Path, default=None, help=argparse.SUPPRESS)
    parser.add_argument("--limit-routes", type=int, default=0, help=argparse.SUPPRESS)
    return parser.parse_args(argv)


def main(argv: Optional[Sequence[str]] = None) -> int:
    args = parse_args(argv)
    frontend_root = args.frontend_root.resolve()
    backend_root = (args.backend_root or (frontend_root.parent / "Engineering-System-Backend-main")).resolve()
    env_values = load_env_values(backend_root / ".env")
    db_url = args.db_url or env_values.get("MONGO_URL", "")
    output_path = (args.output or (frontend_root / f"{PROJECT_DISPLAY_NAME}_توثيق_الصفحات.docx")).resolve()
    screenshots_dir = (args.screenshots_dir if args.screenshots_dir.is_absolute() else frontend_root / args.screenshots_dir).resolve()
    report_path = frontend_root / SEED_REPORT_FILE

    if args.cleanup_seed:
        if not db_url:
            raise RuntimeError("--db-url or backend .env MONGO_URL is required for cleanup.")
        deleted = MongoDocsSeeder(db_url, report_path).cleanup()
        print(json.dumps({"cleanup": deleted}, ensure_ascii=False, indent=2))
        return 0

    seed_ids: Dict[str, str] = {}
    seeder: Optional[MongoDocsSeeder] = None
    try:
        if args.seed_missing_data or args.seed_only:
            if not db_url:
                raise RuntimeError("--db-url or backend .env MONGO_URL is required for seed data.")
            seeder = MongoDocsSeeder(db_url, report_path)
            seed_ids = seeder.seed()
            if not args.auth_token:
                secret = env_values.get("JWT_SECRET")
                if secret and seed_ids.get("userId"):
                    args.auth_token = generate_jwt(secret, seed_ids["userId"])
            if args.seed_only:
                print(json.dumps({"ids": seed_ids, "report": str(report_path)}, ensure_ascii=False, indent=2))
                return 0

        routes, menu, stack = build_docs_model(frontend_root, backend_root)
        if args.limit_routes:
            routes = routes[: args.limit_routes]

        params: Dict[str, Any] = {}
        if args.route_params_file.exists():
            params.update(load_json_file(args.route_params_file))
        if args.route_params_json:
            params.update(json.loads(args.route_params_json))
        if args.mock_api:
            defaults = params.setdefault("defaults", {})
            for key, value in MOCK_ROUTE_PARAM_DEFAULTS.items():
                defaults.setdefault(key, value)
        if seed_ids:
            defaults = params.setdefault("defaults", {})
            for key, value in seed_ids.items():
                if key != "defaults":
                    defaults.setdefault(key, value)
        resolver = RouteParamResolver(params, seed_ids)

        screenshot_results: List[ScreenshotResult] = []
        if args.auto_screenshots:
            with FrontendServer(frontend_root, args.base_url, args.api_base_url):
                screenshot_results = asyncio.run(
                    capture_screenshots_async(routes, resolver, args.base_url, screenshots_dir, args.auth_token, args.strict_screenshots, args.mock_api)
                )
        elif args.capture_screenshots:
            if not wait_for_http(args.base_url, timeout=10):
                raise RuntimeError(f"Application is not reachable at {args.base_url}")
            screenshot_results = asyncio.run(
                capture_screenshots_async(routes, resolver, args.base_url, screenshots_dir, args.auth_token, args.strict_screenshots, args.mock_api)
            )
        else:
            screenshot_results = load_screenshot_report(screenshots_dir / "screenshots_report.json")
        if screenshot_results:
            screenshots_dir.mkdir(parents=True, exist_ok=True)
            write_json(
                screenshots_dir / "screenshots_report.json",
                [
                    {
                        "route": item.route_path,
                        "resolvedPath": item.resolved_path,
                        "screenshot": item.screenshot,
                        "status": item.status,
                        "message": item.message,
                    }
                    for item in screenshot_results
                ],
            )

        create_word_doc(output_path, routes, menu, stack, screenshots_dir, screenshot_results, args.strict_screenshots)
        print(json.dumps({
            "output": str(output_path),
            "screenshotsDir": str(screenshots_dir),
            "routes": len(routes),
            "screenshots": len([r for r in screenshot_results if r.screenshot]),
            "seedReport": str(report_path) if seed_ids else None,
        }, ensure_ascii=False, indent=2))
        return 0
    finally:
        if seeder and not args.keep_seed_data and not args.seed_only:
            try:
                deleted = seeder.cleanup()
                eprint(f"Seed cleanup completed: {json.dumps(deleted, ensure_ascii=False)}")
            except Exception as exc:
                eprint(f"WARNING: seed cleanup failed. Check {report_path}. Error: {exc}")


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except RuntimeError as exc:
        eprint(f"ERROR: {exc}")
        raise SystemExit(2)
