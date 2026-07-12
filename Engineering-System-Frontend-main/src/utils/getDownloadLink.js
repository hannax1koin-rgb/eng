const encodePathSegment = (segment) => {
    try {
        return encodeURIComponent(decodeURIComponent(segment));
    } catch {
        return encodeURIComponent(segment);
    }
};

const encodePathname = (pathname) =>
    pathname
        .split("/")
        .map((segment) => (segment ? encodePathSegment(segment) : segment))
        .join("/");

const getFileUrl = (filePath) => {
    if (!filePath || typeof filePath !== "string") return "";

    const baseUrl = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");
    const normalizedPath = filePath.replaceAll("\\", "/").trim();

    if (/^https?:\/\//i.test(normalizedPath)) {
        try {
            const url = new URL(normalizedPath);
            url.pathname = encodePathname(url.pathname);
            return url.toString();
        } catch {
            return normalizedPath;
        }
    }

    const uploadsIndex = normalizedPath.toLowerCase().indexOf("uploads/");
    if (uploadsIndex !== -1) {
        const relativePath = normalizedPath.slice(uploadsIndex).replace(/^\/+/, "");
        return `${baseUrl}/${encodePathname(relativePath)}`;
    }

    const fileName = normalizedPath.split("/").pop();
    return `${baseUrl}/api/files/download/${encodePathSegment(fileName)}`;
};

export default getFileUrl;
