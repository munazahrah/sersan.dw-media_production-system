import React, { useState, useEffect } from "react";
import {
  ShowcaseItem,
  ShowcaseMediaType,
  ShowcasePlatform,
  OrderGrafis,
  OrderCategory,
  OrderProduct,
  User,
} from "../types";
import { formatDateIndo, formatDateTimeIndo } from "../utils/helpers";
import {
  Images,
  Video,
  Image as ImageIcon,
  PlusCircle,
  Search,
  RotateCcw,
  ExternalLink,
  ArrowLeft,
  Edit,
  Trash2,
  Calendar,
  Building2,
  User as UserIcon,
  X,
  Eye,
  PlayCircle,
  Link2,
  Copy,
  Check,
  CheckCircle2,
  FileCheck2,
  MessageSquare,
  Send,
  Upload,
  LayoutGrid,
  List,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

interface ShowcaseViewProps {
  currentUser: User;
  allUsers: User[];
  orders: OrderGrafis[];
  items: ShowcaseItem[];
  resetSignal?: number;
  onCreateShowcase: (data: Omit<ShowcaseItem, "id" | "createdAt">) => Promise<{
    success: boolean;
    item?: ShowcaseItem;
    message: string;
  }>;
  onUpdateShowcase: (
    id: string,
    data: Partial<Omit<ShowcaseItem, "id" | "createdAt">>,
  ) => Promise<{ success: boolean; message: string }>;
  onDeleteShowcase: (id: string) => Promise<void> | void;
  onSubmitRevision: (
    id: string,
    revisionNote: string,
  ) => Promise<{ success: boolean; item?: ShowcaseItem; message: string }>;
  onApproveRevision: (
    id: string,
  ) => Promise<{ success: boolean; item?: ShowcaseItem; message: string }>;
  onConfirmUpload: (
    id: string,
  ) => Promise<{ success: boolean; item?: ShowcaseItem; message: string }>;
}

const PLATFORMS: ShowcasePlatform[] = [
  "Google Drive",
  "Canva",
  "Capcut",
  "YouTube",
  "Instagram",
  "TikTok",
  "Facebook",
  "Lainnya",
];

const SHOWCASE_ITEMS_PER_SLIDE = 20;

const getPlatformBadgeClass = (platform: ShowcasePlatform): string => {
  switch (platform) {
    case "Google Drive":
      return "bg-success-subtle text-success border border-success-subtle";
    case "Canva":
      return "bg-info-subtle text-info-emphasis border border-info-subtle";
    case "Capcut":
      return "bg-dark-subtle text-dark border border-dark-subtle";
    case "YouTube":
      return "bg-danger text-white";
    case "Instagram":
      return "bg-danger-subtle text-danger border border-danger-subtle";
    case "TikTok":
      return "bg-dark text-white";
    case "Facebook":
      return "bg-primary text-white";
    default:
      return "bg-secondary-subtle text-secondary border border-secondary-subtle";
  }
};

const normalizeExternalUrl = (url: string): string => {
  const trimmed = url.trim();
  if (!trimmed) return "";
  if (/^(javascript|vbscript|data):/i.test(trimmed)) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
};

const getDisplayHost = (rawUrl: string): string => {
  try {
    return new URL(normalizeExternalUrl(rawUrl)).hostname.replace(
      /^www\./i,
      "",
    );
  } catch {
    return rawUrl;
  }
};

const detectPlatformFromUrl = (rawUrl: string): ShowcasePlatform | null => {
  const host = getDisplayHost(rawUrl).toLowerCase();
  if (!host) return null;
  if (host.includes("drive.google.com") || host.includes("docs.google.com"))
    return "Google Drive";
  if (host.includes("canva.com")) return "Canva";
  if (host.includes("capcut.com") || host.includes("capcut.onelink.me"))
    return "Capcut";
  if (host.includes("youtube.com") || host.includes("youtu.be"))
    return "YouTube";
  if (host.includes("instagram.com") || host.includes("instagr.am"))
    return "Instagram";
  if (host.includes("tiktok.com")) return "TikTok";
  if (host.includes("facebook.com") || host.includes("fb.watch"))
    return "Facebook";
  return null;
};

type ParsedMediaSource =
  | { kind: "youtube"; id: string; url: string }
  | { kind: "gdrive"; id: string; url: string }
  | { kind: "gdrive_folder"; id: string; url: string }
  | {
      kind: "gdocs";
      docType: "document" | "spreadsheets" | "presentation";
      id: string;
      url: string;
    }
  | { kind: "canva"; embedUrl: string; url: string }
  | { kind: "figma"; embedUrl: string; url: string }
  | { kind: "vimeo"; id: string; url: string }
  | { kind: "instagram"; igType: string; code: string; url: string }
  | { kind: "tiktok"; videoId?: string; url: string }
  | { kind: "facebook"; embedUrl: string; url: string }
  | { kind: "embed_page"; label: string; embedUrl: string; url: string }
  | { kind: "webpage"; label: string; url: string }
  | {
      kind: "direct";
      url: string;
      mediaUrl: string;
      hint: "video" | "image" | "unknown";
    };

const WEBPAGE_HOST_LABELS: Array<{ test: RegExp; label: string }> = [
  {
    test: /(?:^|\.)drive\.google\.com$|(?:^|\.)docs\.google\.com$/i,
    label: "Google Drive",
  },
  { test: /(?:^|\.)canva\.com$/i, label: "Canva" },
  {
    test: /(?:^|\.)capcut\.com$|(?:^|\.)capcut\.onelink\.me$/i,
    label: "Capcut",
  },
  { test: /(?:^|\.)figma\.com$/i, label: "Figma" },
  { test: /(?:^|\.)facebook\.com$|(?:^|\.)fb\.watch$/i, label: "Facebook" },
  { test: /(?:^|\.)tiktok\.com$/i, label: "TikTok" },
  { test: /(?:^|\.)instagram\.com$|(?:^|\.)instagr\.am$/i, label: "Instagram" },
  { test: /(?:^|\.)behance\.net$/i, label: "Behance" },
  { test: /(?:^|\.)dribbble\.com$/i, label: "Dribbble" },
  { test: /(?:^|\.)dropbox\.com$/i, label: "Dropbox" },
  {
    test: /(?:^|\.)onedrive\.live\.com$|(?:^|\.)1drv\.ms$/i,
    label: "OneDrive",
  },
];

const toDropboxRawUrl = (url: string): string => {
  try {
    const parsed = new URL(url);
    if (!/(?:^|\.)dropbox\.com$/i.test(parsed.hostname)) return url;
    if (!/\/(s|scl\/fi)\//i.test(parsed.pathname)) return url;
    parsed.searchParams.delete("dl");
    parsed.searchParams.set("raw", "1");
    return parsed.toString();
  } catch {
    return url;
  }
};

const withVideoFrameHash = (url: string): string => {
  if (!url || url.includes("#")) return url;
  return `${url}#t=0.1`;
};

const parseMediaSource = (rawUrl: string): ParsedMediaSource => {
  const url = normalizeExternalUrl(rawUrl);

  const ytMatch = url.match(
    /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/i,
  );
  if (ytMatch?.[1]) {
    return { kind: "youtube", id: ytMatch[1], url };
  }

  if (/drive\.google\.com/i.test(url)) {
    const folderMatch = url.match(
      /\/drive\/(?:u\/\d+\/)?folders\/([A-Za-z0-9_-]+)/i,
    );
    if (folderMatch?.[1]) {
      return { kind: "gdrive_folder", id: folderMatch[1], url };
    }
    const driveMatch =
      url.match(/\/file\/(?:u\/\d+\/)?d\/([A-Za-z0-9_-]+)/i) ||
      url.match(/[?&]id=([A-Za-z0-9_-]+)/i);
    if (driveMatch?.[1]) {
      return { kind: "gdrive", id: driveMatch[1], url };
    }
  }

  if (/docs\.google\.com/i.test(url)) {
    const docsMatch = url.match(
      /docs\.google\.com\/(document|spreadsheets|presentation)\/(?:u\/\d+\/)?d\/([A-Za-z0-9_-]+)/i,
    );
    if (docsMatch?.[1] && docsMatch?.[2]) {
      return {
        kind: "gdocs",
        docType: docsMatch[1].toLowerCase() as
          | "document"
          | "spreadsheets"
          | "presentation",
        id: docsMatch[2],
        url,
      };
    }
  }

  const canvaMatch = url.match(
    /canva\.com\/design\/([A-Za-z0-9_-]+)(?:\/([A-Za-z0-9_-]+))?/i,
  );
  if (canvaMatch?.[1]) {
    const tokenPart = canvaMatch[2] ? `/${canvaMatch[2]}` : "";
    return {
      kind: "canva",
      embedUrl: `https://www.canva.com/design/${canvaMatch[1]}${tokenPart}/view?embed`,
      url,
    };
  }

  if (/figma\.com\/(file|design|proto|board)\//i.test(url)) {
    return {
      kind: "figma",
      embedUrl: `https://www.figma.com/embed?embed_host=share&url=${encodeURIComponent(url)}`,
      url,
    };
  }

  const vimeoMatch = url.match(/vimeo\.com\/(?:video\/)?(\d+)/i);
  if (vimeoMatch?.[1]) {
    return { kind: "vimeo", id: vimeoMatch[1], url };
  }

  const igMatch = url.match(
    /instagram\.com\/(p|reel|reels|tv)\/([A-Za-z0-9_-]+)/i,
  );
  if (igMatch?.[1] && igMatch?.[2]) {
    const igType =
      igMatch[1].toLowerCase() === "reels" ? "reel" : igMatch[1].toLowerCase();
    return { kind: "instagram", igType, code: igMatch[2], url };
  }

  const ttMatch = url.match(/tiktok\.com\/@[^/]+\/(?:video|photo)\/(\d+)/i);
  if (ttMatch?.[1]) {
    return { kind: "tiktok", videoId: ttMatch[1], url };
  }
  if (/(?:^|\.)tiktok\.com/i.test(getDisplayHost(url))) {
    return { kind: "tiktok", url };
  }

  if (
    /(?:^|\.)facebook\.com$|(?:^|\.)fb\.watch$/i.test(getDisplayHost(url))
  ) {
    const isVideo =
      /\/(videos|reel|watch)\//i.test(url) || /fb\.watch/i.test(url);
    const pluginPath = isVideo ? "video.php" : "post.php";
    return {
      kind: "facebook",
      embedUrl: `https://www.facebook.com/plugins/${pluginPath}?href=${encodeURIComponent(url)}&show_text=false`,
      url,
    };
  }

  const behanceMatch = url.match(/behance\.net\/gallery\/(\d+)/i);
  if (behanceMatch?.[1]) {
    return {
      kind: "embed_page",
      label: "Behance",
      embedUrl: `https://www.behance.net/embed/project/${behanceMatch[1]}?ilo0=1`,
      url,
    };
  }

  const dropboxRaw = toDropboxRawUrl(url);
  const lower = dropboxRaw.toLowerCase();
  if (/\.(mp4|webm|ogg|mov|m4v|mkv)(\?.*|#.*)?$/i.test(lower)) {
    return { kind: "direct", url, mediaUrl: dropboxRaw, hint: "video" };
  }

  if (/\.(jpg|jpeg|png|gif|webp|svg|avif|bmp)(\?.*|#.*)?$/i.test(lower)) {
    return { kind: "direct", url, mediaUrl: dropboxRaw, hint: "image" };
  }

  if (dropboxRaw !== url) {
    return { kind: "direct", url, mediaUrl: dropboxRaw, hint: "unknown" };
  }

  try {
    const parsedHost = new URL(url).hostname.toLowerCase();
    for (const entry of WEBPAGE_HOST_LABELS) {
      if (entry.test.test(parsedHost)) {
        return { kind: "webpage", label: entry.label, url };
      }
    }
  } catch {
    // fallback below
  }

  return { kind: "direct", url, mediaUrl: url, hint: "unknown" };
};

interface ShowcaseMediaPreviewProps {
  mediaUrl: string;
  mediaType: ShowcaseMediaType;
  judul: string;
  mode: "card" | "detail" | "form";
}

const ShowcaseMediaPreview: React.FC<ShowcaseMediaPreviewProps> = ({
  mediaUrl,
  mediaType,
  judul,
  mode,
}) => {
  const parsed = parseMediaSource(mediaUrl);

  const getInitialStage = (): "video" | "image" | "fallback" => {
    if (parsed.kind !== "direct") return "image";
    if (parsed.hint === "video") return "video";
    if (parsed.hint === "image") return "image";
    return mediaType === "video" ? "video" : "image";
  };

  const [directStage, setDirectStage] = useState<
    "video" | "image" | "fallback"
  >(getInitialStage);
  const [ytThumbStage, setYtThumbStage] = useState<"hq" | "mq" | "fallback">(
    "hq",
  );
  const [driveThumbStage, setDriveThumbStage] = useState<
    "thumb" | "lh3" | "fallback"
  >("thumb");
  const [oembedThumb, setOembedThumb] = useState<string | null>(null);

  useEffect(() => {
    setDirectStage(getInitialStage());
    setYtThumbStage("hq");
    setDriveThumbStage("thumb");
    setOembedThumb(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mediaUrl, mediaType]);

  // Ambil thumbnail resmi via oEmbed (CORS-friendly) untuk kartu TikTok & Vimeo
  useEffect(() => {
    if (mode !== "card") return;
    if (parsed.kind !== "tiktok" && parsed.kind !== "vimeo") return;

    const controller = new AbortController();
    const endpoint =
      parsed.kind === "tiktok"
        ? `https://www.tiktok.com/oembed?url=${encodeURIComponent(parsed.url)}`
        : `https://vimeo.com/api/oembed.json?url=${encodeURIComponent(parsed.url)}`;

    fetch(endpoint, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { thumbnail_url?: string } | null) => {
        if (data?.thumbnail_url) {
          setOembedThumb(data.thumbnail_url);
        }
      })
      .catch(() => {
        // Fallback card tetap tampil jika oEmbed tidak tersedia
      });

    return () => controller.abort();
  }, [mode, parsed.kind, parsed.url]);

  const maxH = mode === "form" ? "260px" : mode === "detail" ? "460px" : "100%";
  const frameH = mode === "form" ? "260px" : "440px";

  const renderFallbackCard = (
    label: string,
    accentClass = "text-primary",
    subtitle?: string,
  ) => (
    <div
      className={`w-100 ${mode === "card" ? "h-100 py-2 px-2 gap-1" : "py-4 px-3 gap-2"} text-center text-muted d-flex flex-column align-items-center justify-content-center bg-light`}
      style={
        mode === "card"
          ? undefined
          : { minHeight: mode === "form" ? "180px" : "240px" }
      }
    >
      {mediaType === "video" ? (
        <PlayCircle
          size={mode === "card" ? 24 : 42}
          className={`${accentClass} opacity-75`}
        />
      ) : (
        <ImageIcon
          size={mode === "card" ? 24 : 42}
          className={`${accentClass} opacity-75`}
        />
      )}
      <div
        className="fw-semibold text-dark"
        style={{
          fontSize: mode === "card" ? "0.66rem" : "0.88rem",
          lineHeight: 1.2,
        }}
      >
        {label}
      </div>
      <div
        className="text-muted text-truncate"
        style={{
          fontSize: mode === "card" ? "0.6rem" : "0.74rem",
          maxWidth: mode === "card" ? "130px" : "320px",
        }}
      >
        {subtitle || getDisplayHost(parsed.url)}
      </div>
      {mode !== "card" && parsed.url && (
        <a
          href={parsed.url}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-primary btn-sm mt-1 d-inline-flex align-items-center gap-1.5 fw-semibold"
        >
          <ExternalLink size={13} />
          <span>Buka Tautan</span>
        </a>
      )}
    </div>
  );

  const renderIframeFooter = (hintText: string) => (
    <div className="px-3 py-2 bg-light border-top d-flex align-items-center justify-content-between flex-wrap gap-2 text-start">
      <span className="text-muted small">{hintText}</span>
      <a
        href={parsed.url}
        target="_blank"
        rel="noopener noreferrer"
        className="btn btn-outline-primary btn-sm py-0.5 px-2 d-inline-flex align-items-center gap-1"
      >
        <ExternalLink size={12} />
        <span>Buka Tautan</span>
      </a>
    </div>
  );

  const renderCardIframe = (
    src: string,
    title: string,
    options?: {
      bgClass?: string;
      width?: string;
      height?: string;
      marginTop?: string;
    },
  ) => (
    <div
      className={`position-relative w-100 h-100 ${options?.bgClass || "bg-dark"} overflow-hidden`}
    >
      <iframe
        src={src}
        title={title}
        scrolling="no"
        className="border-0 d-block position-absolute top-50 start-50 translate-middle"
        loading="lazy"
        referrerPolicy="strict-origin-when-cross-origin"
        style={{
          width: options?.width || "126%",
          height: options?.height || "240px",
          marginTop: options?.marginTop || "0px",
          pointerEvents: "none",
          overflow: "hidden",
        }}
      />
    </div>
  );

  if (!parsed.url) {
    return renderFallbackCard("Tautan Hasil Belum Tersedia", "text-secondary");
  }

  if (parsed.kind === "youtube") {
    if (mode === "card") {
      const ytImgSrc =
        ytThumbStage === "hq"
          ? `https://img.youtube.com/vi/${parsed.id}/hqdefault.jpg`
          : `https://img.youtube.com/vi/${parsed.id}/mqdefault.jpg`;

      return (
        <div className="position-relative w-100 h-100 bg-dark overflow-hidden">
          {ytThumbStage !== "fallback" ? (
            <img
              src={ytImgSrc}
              alt={judul || "YouTube Thumbnail"}
              referrerPolicy="no-referrer"
              className="w-100 h-100 object-fit-cover d-block"
              style={{ transform: "scale(1.18)" }}
              onError={() =>
                setYtThumbStage((prev) => (prev === "hq" ? "mq" : "fallback"))
              }
            />
          ) : (
            <div className="w-100 h-100 d-flex flex-column align-items-center justify-content-center text-white gap-1">
              <PlayCircle size={28} />
              <span style={{ fontSize: "0.72rem" }} className="fw-semibold">
                Video YouTube
              </span>
            </div>
          )}
          <span
            className="position-absolute top-50 start-50 translate-middle bg-dark bg-opacity-75 text-white rounded-circle d-flex align-items-center justify-content-center"
            style={{ width: "34px", height: "34px" }}
          >
            <PlayCircle size={18} />
          </span>
        </div>
      );
    }

    return (
      <div>
        <iframe
          src={`https://www.youtube.com/embed/${parsed.id}`}
          title={judul || "YouTube Preview"}
          className="w-100 border-0 bg-dark d-block"
          style={{ height: frameH }}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
        {renderIframeFooter(
          "Jika preview YouTube tidak termuat, buka langsung melalui tautan.",
        )}
      </div>
    );
  }

  if (parsed.kind === "gdrive") {
    if (mode === "card") {
      const driveImgSrc =
        driveThumbStage === "thumb"
          ? `https://drive.google.com/thumbnail?id=${parsed.id}&sz=w800`
          : `https://lh3.googleusercontent.com/d/${parsed.id}=w800`;

      return driveThumbStage !== "fallback" ? (
        <div className="position-relative w-100 h-100 bg-dark overflow-hidden">
          <img
            src={driveImgSrc}
            alt={judul || "Google Drive Media"}
            referrerPolicy="no-referrer"
            className="w-100 h-100 object-fit-cover d-block"
            onError={() =>
              setDriveThumbStage((prev) =>
                prev === "thumb" ? "lh3" : "fallback",
              )
            }
          />
          {mediaType === "video" && (
            <span
              className="position-absolute top-50 start-50 translate-middle bg-dark bg-opacity-75 text-white rounded-circle d-flex align-items-center justify-content-center"
              style={{ width: "34px", height: "34px" }}
            >
              <PlayCircle size={18} />
            </span>
          )}
        </div>
      ) : (
        renderFallbackCard(
          `Hasil ${mediaType === "video" ? "Video" : "Graphic Design"} (Google Drive)`,
          mediaType === "video" ? "text-primary" : "text-success",
        )
      );
    }

    return (
      <div>
        <iframe
          src={`https://drive.google.com/file/d/${parsed.id}/preview`}
          title={judul || "Google Drive Preview"}
          className="w-100 border-0 bg-light d-block"
          style={{ height: frameH }}
          allow="autoplay"
          allowFullScreen
        />
        {renderIframeFooter(
          "Jika file tidak tampil di preview, pastikan akses Drive publik dan buka melalui tautan.",
        )}
      </div>
    );
  }

  if (parsed.kind === "gdrive_folder") {
    if (mode === "card") {
      return renderCardIframe(
        `https://drive.google.com/embeddedfolderview?id=${parsed.id}#grid`,
        judul || "Google Drive Folder Preview",
        { bgClass: "bg-white", width: "120%", height: "230px" },
      );
    }

    return (
      <div>
        <iframe
          src={`https://drive.google.com/embeddedfolderview?id=${parsed.id}#grid`}
          title={judul || "Google Drive Folder Preview"}
          className="w-100 border-0 bg-white d-block"
          style={{ height: frameH }}
        />
        {renderIframeFooter(
          "Jika isi folder Google Drive tidak termuat, buka langsung melalui tautan.",
        )}
      </div>
    );
  }

  if (parsed.kind === "gdocs") {
    if (mode === "card") {
      return renderCardIframe(
        `https://docs.google.com/${parsed.docType}/d/${parsed.id}/preview`,
        judul || "Google Docs Preview",
        { bgClass: "bg-white", width: "122%", height: "240px", marginTop: "8px" },
      );
    }

    return (
      <div>
        <iframe
          src={`https://docs.google.com/${parsed.docType}/d/${parsed.id}/preview`}
          title={judul || "Google Docs Preview"}
          className="w-100 border-0 bg-white d-block"
          style={{ height: frameH }}
          allowFullScreen
        />
        {renderIframeFooter(
          "Jika preview dokumen tidak termuat, buka langsung melalui tautan.",
        )}
      </div>
    );
  }

  if (parsed.kind === "canva") {
    if (mode === "card") {
      return renderCardIframe(
        parsed.embedUrl,
        judul || "Canva Preview",
        { bgClass: "bg-dark", width: "124%", height: "240px" },
      );
    }

    return (
      <div>
        <iframe
          src={parsed.embedUrl}
          title={judul || "Canva Preview"}
          className="w-100 border-0 bg-white d-block"
          style={{ height: frameH }}
          allowFullScreen
        />
        {renderIframeFooter(
          "Jika preview Canva tidak termuat (pengaturan privasi tautan), buka langsung melalui tautan.",
        )}
      </div>
    );
  }

  if (parsed.kind === "figma") {
    if (mode === "card") {
      return renderCardIframe(
        parsed.embedUrl,
        judul || "Figma Preview",
        { bgClass: "bg-dark", width: "126%", height: "250px" },
      );
    }

    return (
      <div>
        <iframe
          src={parsed.embedUrl}
          title={judul || "Figma Preview"}
          className="w-100 border-0 bg-white d-block"
          style={{ height: frameH }}
          allowFullScreen
        />
        {renderIframeFooter(
          "Jika preview Figma tidak termuat, buka langsung melalui tautan.",
        )}
      </div>
    );
  }

  if (parsed.kind === "vimeo") {
    if (mode === "card") {
      if (oembedThumb) {
        return (
          <div className="position-relative w-100 h-100 bg-dark overflow-hidden">
            <img
              src={oembedThumb}
              alt={judul || "Vimeo Thumbnail"}
              referrerPolicy="no-referrer"
              className="w-100 h-100 object-fit-cover d-block"
              onError={() => setOembedThumb(null)}
            />
            <span
              className="position-absolute top-50 start-50 translate-middle bg-dark bg-opacity-75 text-white rounded-circle d-flex align-items-center justify-content-center"
              style={{ width: "34px", height: "34px" }}
            >
              <PlayCircle size={18} />
            </span>
          </div>
        );
      }
      return renderFallbackCard("Video Vimeo", "text-primary");
    }

    return (
      <div>
        <iframe
          src={`https://player.vimeo.com/video/${parsed.id}`}
          title={judul || "Vimeo Preview"}
          className="w-100 border-0 bg-dark d-block"
          style={{ height: frameH }}
          allow="autoplay; fullscreen; picture-in-picture"
          allowFullScreen
        />
        {renderIframeFooter(
          "Jika preview Vimeo tidak termuat, buka langsung melalui tautan.",
        )}
      </div>
    );
  }

  if (parsed.kind === "instagram") {
    if (mode === "card") {
      return renderCardIframe(
        `https://www.instagram.com/${parsed.igType}/${parsed.code}/embed/`,
        judul || "Instagram Preview",
        { bgClass: "bg-dark", width: "136%", height: "340px", marginTop: "-18px" },
      );
    }

    return (
      <div>
        <iframe
          src={`https://www.instagram.com/${parsed.igType}/${parsed.code}/embed/`}
          title={judul || "Instagram Preview"}
          className="w-100 border-0 bg-white d-block"
          style={{ height: mode === "form" ? "300px" : "460px" }}
          allowFullScreen
        />
        {renderIframeFooter(
          "Jika preview Instagram tidak termuat, buka langsung melalui tautan.",
        )}
      </div>
    );
  }

  if (parsed.kind === "tiktok") {
    if (mode === "card") {
      if (oembedThumb) {
        return (
          <div className="position-relative w-100 h-100 bg-dark overflow-hidden">
            <img
              src={oembedThumb}
              alt={judul || "TikTok Thumbnail"}
              referrerPolicy="no-referrer"
              className="w-100 h-100 object-fit-cover d-block"
              onError={() => setOembedThumb(null)}
            />
            <span
              className="position-absolute top-50 start-50 translate-middle bg-dark bg-opacity-75 text-white rounded-circle d-flex align-items-center justify-content-center"
              style={{ width: "34px", height: "34px" }}
            >
              <PlayCircle size={18} />
            </span>
          </div>
        );
      }
      if (parsed.videoId) {
        return renderCardIframe(
          `https://www.tiktok.com/embed/v2/${parsed.videoId}`,
          judul || "TikTok Preview",
          { bgClass: "bg-dark", width: "145%", height: "360px" },
        );
      }
      return renderFallbackCard("Hasil Video (TikTok)", "text-dark");
    }

    if (parsed.videoId) {
      return (
        <div>
          <iframe
            src={`https://www.tiktok.com/embed/v2/${parsed.videoId}`}
            title={judul || "TikTok Preview"}
            className="w-100 border-0 bg-white d-block"
            style={{ height: mode === "form" ? "320px" : "480px" }}
            allowFullScreen
          />
          {renderIframeFooter(
            "Jika preview TikTok tidak termuat, akses langsung melalui tautan.",
          )}
        </div>
      );
    }

    return renderFallbackCard("Hasil Video (TikTok)", "text-dark");
  }

  if (parsed.kind === "facebook") {
    if (mode === "card") {
      return renderCardIframe(
        parsed.embedUrl,
        judul || "Facebook Preview",
        { bgClass: "bg-dark", width: "132%", height: "280px" },
      );
    }

    return (
      <div>
        <iframe
          src={parsed.embedUrl}
          title={judul || "Facebook Preview"}
          className="w-100 border-0 bg-white d-block"
          style={{ height: frameH }}
          allowFullScreen
        />
        {renderIframeFooter(
          "Jika preview Facebook tidak termuat (pengaturan privasi), buka langsung melalui tautan.",
        )}
      </div>
    );
  }

  if (parsed.kind === "embed_page") {
    if (mode === "card") {
      return renderCardIframe(
        parsed.embedUrl,
        judul || `${parsed.label} Preview`,
        { bgClass: "bg-dark", width: "126%", height: "250px" },
      );
    }

    return (
      <div>
        <iframe
          src={parsed.embedUrl}
          title={judul || `${parsed.label} Preview`}
          className="w-100 border-0 bg-white d-block"
          style={{ height: frameH }}
          allowFullScreen
        />
        {renderIframeFooter(
          `Jika preview ${parsed.label} tidak termuat, buka langsung melalui tautan.`,
        )}
      </div>
    );
  }

  if (parsed.kind === "webpage") {
    if (mode === "card") {
      return renderCardIframe(
        parsed.url,
        judul || `${parsed.label} Preview`,
        { bgClass: "bg-dark", width: "126%", height: "250px" },
      );
    }

    return (
      <div>
        <iframe
          src={parsed.url}
          title={judul || `${parsed.label} Preview`}
          className="w-100 border-0 bg-white d-block"
          style={{ height: frameH }}
          allowFullScreen
        />
        {renderIframeFooter(
          `Jika preview ${parsed.label} diblokir oleh situs sumber, buka langsung melalui tautan.`,
        )}
      </div>
    );
  }

  if (directStage === "video") {
    return (
      <div
        className={
          mode === "card"
            ? "position-relative w-100 h-100 bg-dark overflow-hidden"
            : "w-100 bg-dark"
        }
      >
        <video
          key={parsed.mediaUrl}
          src={
            mode === "card"
              ? withVideoFrameHash(parsed.mediaUrl)
              : parsed.mediaUrl
          }
          controls={mode !== "card"}
          muted={mode === "card"}
          playsInline
          preload="metadata"
          className={
            mode === "card"
              ? "w-100 h-100 object-fit-cover d-block"
              : "w-100 bg-dark d-block"
          }
          style={mode === "card" ? undefined : { maxHeight: maxH }}
          onError={() => {
            if (parsed.hint === "unknown" && mediaType === "video") {
              setDirectStage("image");
            } else {
              setDirectStage("fallback");
            }
          }}
        />
        {mode === "card" && (
          <span
            className="position-absolute bottom-0 end-0 m-2 bg-dark bg-opacity-75 text-white rounded-circle d-flex align-items-center justify-content-center"
            style={{ width: "30px", height: "30px" }}
          >
            <PlayCircle size={16} />
          </span>
        )}
      </div>
    );
  }

  if (directStage === "image") {
    return (
      <div
        className={
          mode === "card"
            ? "w-100 h-100 bg-light overflow-hidden"
            : "w-100 bg-light text-center"
        }
      >
        <img
          key={parsed.mediaUrl}
          src={parsed.mediaUrl}
          alt={judul || "Preview hasil order"}
          referrerPolicy="no-referrer"
          className={
            mode === "card"
              ? "w-100 h-100 object-fit-cover d-block"
              : "w-100 object-fit-contain d-block mx-auto"
          }
          style={mode === "card" ? undefined : { maxHeight: maxH }}
          onError={() => {
            if (parsed.hint === "unknown" && mediaType === "graphic") {
              setDirectStage("video");
            } else {
              setDirectStage("fallback");
            }
          }}
        />
      </div>
    );
  }

  return renderFallbackCard(
    `Tautan Hasil (${mediaType === "video" ? "Video" : "Graphic Design"})`,
    mediaType === "video" ? "text-primary" : "text-success",
  );
};

export const ShowcaseView: React.FC<ShowcaseViewProps> = ({
  currentUser,
  allUsers,
  orders,
  items,
  resetSignal,
  onCreateShowcase,
  onUpdateShowcase,
  onDeleteShowcase,
  onSubmitRevision,
  onApproveRevision,
  onConfirmUpload,
}) => {
  // Filters
  const [mediaTypeFilter, setMediaTypeFilter] = useState<
    "all" | ShowcaseMediaType
  >("all");
  const [platformFilter, setPlatformFilter] = useState<string>("all");
  const [produkFilter, setProdukFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Pages & Detail state
  const [viewMode, setViewMode] = useState<"list" | "form" | "detail">("list");
  const [displayLayout, setDisplayLayout] = useState<"grid" | "list">("grid");
  const [currentSlide, setCurrentSlide] = useState<number>(1);
  const [editingItem, setEditingItem] = useState<ShowcaseItem | null>(null);
  const [selectedDetail, setSelectedDetail] = useState<ShowcaseItem | null>(
    null,
  );
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

  // User revision note state (Detail view)
  const [revisionDraft, setRevisionDraft] = useState("");
  const [revisionError, setRevisionError] = useState("");
  const [revisionSuccess, setRevisionSuccess] = useState("");

  // Admin Form state
  const [selectedOrderId, setSelectedOrderId] = useState<string>("");
  const [formJudul, setFormJudul] = useState("");
  const [formMediaType, setFormMediaType] =
    useState<ShowcaseMediaType>("graphic");
  const [formKategori, setFormKategori] = useState<OrderCategory>("reguler");
  const [formProduk, setFormProduk] = useState<OrderProduct>("desain promo");
  const [formPostUrl, setFormPostUrl] = useState("");
  const [formPerusahaan, setFormPerusahaan] = useState("");
  const [formDikerjakanOleh, setFormDikerjakanOleh] = useState("");
  const [formUploadedAt, setFormUploadedAt] = useState(
    () => new Date().toISOString().split("T")[0],
  );
  const [formCatatan, setFormCatatan] = useState("");
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isActionLoading, setIsActionLoading] = useState(false);

  useEffect(() => {
    if (resetSignal !== undefined && resetSignal > 0) {
      setViewMode("list");
      setEditingItem(null);
      setSelectedDetail(null);
      setConfirmDeleteId(null);
      setHighlightedId(null);
      setCurrentSlide(1);
      setRevisionError("");
      setRevisionSuccess("");
    }
  }, [resetSignal]);

  useEffect(() => {
    setCurrentSlide(1);
  }, [mediaTypeFilter, platformFilter, produkFilter, searchQuery]);

  useEffect(() => {
    if (!highlightedId) return;
    const timer = setTimeout(() => setHighlightedId(null), 6000);
    return () => clearTimeout(timer);
  }, [highlightedId]);

  const isAdmin = currentUser.role === "admin";
  const adminUsers = allUsers.filter((u) => u.role === "admin");

  // Prioritaskan order yang berstatus "Selesai" di bagian atas dropdown
  const sortedOrdersForImport = [...orders].sort((a, b) => {
    if (a.status === "Selesai" && b.status !== "Selesai") return -1;
    if (a.status !== "Selesai" && b.status === "Selesai") return 1;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  const resetForm = () => {
    setSelectedOrderId("");
    setFormJudul("");
    setFormMediaType("graphic");
    setFormKategori("reguler");
    setFormProduk("desain promo");
    setFormPostUrl("");
    setFormPerusahaan("");
    setFormDikerjakanOleh("");
    setFormUploadedAt(new Date().toISOString().split("T")[0]);
    setFormCatatan("");
    setFormError("");
  };

  const openCreateForm = () => {
    if (!isAdmin) return;
    resetForm();
    setHighlightedId(null);
    setEditingItem(null);
    setSelectedDetail(null);
    setViewMode("form");
  };

  const openEditForm = (item: ShowcaseItem) => {
    if (!isAdmin) return;
    setHighlightedId(null);
    setEditingItem(item);
    setSelectedOrderId(item.orderId || "");
    setFormJudul(item.judul);
    setFormMediaType(item.mediaType);
    setFormKategori(item.kategori);
    setFormProduk(item.produk);
    setFormPostUrl(item.postUrl || item.mediaDataUrl || "");
    setFormPerusahaan(item.namaPerusahaan);
    setFormDikerjakanOleh(item.dikerjakanOleh);
    setFormUploadedAt(item.uploadedAt);
    setFormCatatan(item.caption || "");
    setFormError("");
    setViewMode("form");
  };

  const openDetailView = (item: ShowcaseItem) => {
    setSelectedDetail(item);
    setRevisionDraft(item.revisionNote || "");
    setRevisionError("");
    setRevisionSuccess("");
    setViewMode("detail");
  };

  const handleImportFromOrder = (orderId: string) => {
    setSelectedOrderId(orderId);
    if (!orderId) {
      if (!editingItem) {
        setFormJudul("");
        setFormPerusahaan("");
        setFormDikerjakanOleh("");
      }
      return;
    }

    const order = orders.find((o) => o.id === orderId);
    if (!order) return;

    const inferredType: ShowcaseMediaType =
      order.produk === "feed video" || order.produk === "reels"
        ? "video"
        : "graphic";

    setFormJudul(order.judul);
    setFormKategori(order.kategori);
    setFormProduk(order.produk);
    setFormMediaType(inferredType);
    setFormPerusahaan(order.namaPerusahaan);
    setFormDikerjakanOleh(
      order.dikerjakanOleh || adminUsers[0]?.namaIdentitas || "",
    );
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || isSubmitting) return;
    setFormError("");

    const linkedOrder = selectedOrderId
      ? orders.find((o) => o.id === selectedOrderId)
      : undefined;
    if (!editingItem && !linkedOrder) {
      setFormError("Pilih dari Data Order Produksi wajib dipilih.");
      return;
    }

    const resolvedJudul = (
      linkedOrder?.judul ||
      formJudul ||
      editingItem?.judul ||
      ""
    ).trim();
    if (!resolvedJudul) {
      setFormError("Data Order Produksi wajib dipilih.");
      return;
    }

    if (!formUploadedAt) {
      setFormError("Tanggal selesai / input hasil wajib diisi.");
      return;
    }

    const resolvedPerusahaan = (
      linkedOrder?.namaPerusahaan ||
      formPerusahaan ||
      editingItem?.namaPerusahaan ||
      ""
    ).trim();
    if (!resolvedPerusahaan) {
      setFormError(
        "Klien / nama perusahaan wajib tersedia dari Data Order Produksi.",
      );
      return;
    }

    const normalizedUrl = normalizeExternalUrl(formPostUrl);
    if (!normalizedUrl) {
      setFormError(
        "Tautan (link) hasil order wajib diisi dengan URL yang valid.",
      );
      return;
    }

    const resolvedPlatform: ShowcasePlatform =
      detectPlatformFromUrl(normalizedUrl) || "Lainnya";

    const payload: Omit<ShowcaseItem, "id" | "createdAt"> = {
      orderId: linkedOrder?.id || editingItem?.orderId || undefined,
      nomorOrder:
        linkedOrder?.nomorOrder || editingItem?.nomorOrder || undefined,
      judul: resolvedJudul,
      kategori: formKategori,
      produk: formProduk,
      mediaType: formMediaType,
      platform: resolvedPlatform,
      postUrl: normalizedUrl,
      mediaDataUrl: normalizedUrl,
      caption: formCatatan.trim(),
      namaPerusahaan: resolvedPerusahaan,
      dikerjakanOleh: formDikerjakanOleh.trim(),
      uploadedAt: formUploadedAt,
      publishedBy: editingItem
        ? editingItem.publishedBy
        : currentUser.namaIdentitas,
    };

    setIsSubmitting(true);
    try {
      if (editingItem) {
        const res = await onUpdateShowcase(editingItem.id, payload);
        if (!res.success) {
          setFormError(res.message || "Gagal memperbarui hasil Showcase.");
          return;
        }
        setHighlightedId(editingItem.id);
      } else {
        const res = await onCreateShowcase(payload);
        if (!res.success) {
          setFormError(res.message || "Gagal menyimpan hasil ke Showcase.");
          return;
        }
        setHighlightedId(res.item?.id || null);
      }

      // Tutup form & detail agar otomatis kembali ke tampilan utama fitur Showcase
      resetForm();
      handleResetFilters();
      setSelectedDetail(null);
      setConfirmDeleteId(null);
      setEditingItem(null);
      setViewMode("list");
      try {
        window.scrollTo({ top: 0, behavior: "smooth" });
      } catch {
        window.scrollTo(0, 0);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyLink = async (id: string, link: string) => {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Clipboard fallback ignored silently
    }
  };

  const handleResetFilters = () => {
    setMediaTypeFilter("all");
    setPlatformFilter("all");
    setProdukFilter("all");
    setSearchQuery("");
    setCurrentSlide(1);
  };

  const filteredItems = items.filter((item) => {
    const matchType =
      mediaTypeFilter === "all" || item.mediaType === mediaTypeFilter;
    const matchPlatform =
      platformFilter === "all" || item.platform === platformFilter;
    const matchProduk = produkFilter === "all" || item.produk === produkFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchSearch =
      !q ||
      item.judul.toLowerCase().includes(q) ||
      item.namaPerusahaan.toLowerCase().includes(q) ||
      item.dikerjakanOleh.toLowerCase().includes(q) ||
      (item.nomorOrder && item.nomorOrder.toLowerCase().includes(q)) ||
      item.platform.toLowerCase().includes(q) ||
      item.caption.toLowerCase().includes(q) ||
      (item.revisionNote && item.revisionNote.toLowerCase().includes(q));

    return matchType && matchPlatform && matchProduk && matchSearch;
  });

  const totalSlides = Math.max(
    1,
    Math.ceil(filteredItems.length / SHOWCASE_ITEMS_PER_SLIDE),
  );
  const safeSlide = Math.min(currentSlide, totalSlides);
  const slideStartIndex = (safeSlide - 1) * SHOWCASE_ITEMS_PER_SLIDE;
  const paginatedItems = filteredItems.slice(
    slideStartIndex,
    slideStartIndex + SHOWCASE_ITEMS_PER_SLIDE,
  );

  const handleChangeSlide = (nextSlide: number) => {
    const clamped = Math.max(1, Math.min(nextSlide, totalSlides));
    if (clamped === safeSlide) return;
    setCurrentSlide(clamped);
    try {
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      window.scrollTo(0, 0);
    }
  };

  // Counters
  const totalCount = items.length;
  const graphicCount = items.filter((i) => i.mediaType === "graphic").length;
  const videoCount = items.filter((i) => i.mediaType === "video").length;

  const activeDetail = selectedDetail
    ? items.find((i) => i.id === selectedDetail.id) || selectedDetail
    : null;

  const handleSaveRevision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDetail || isAdmin || isActionLoading) return;
    setRevisionError("");
    setRevisionSuccess("");

    const trimmed = revisionDraft.trim();
    if (!trimmed) {
      setRevisionError(
        "Silakan masukkan catatan revisi terlebih dahulu sebelum menyimpan.",
      );
      return;
    }

    setIsActionLoading(true);
    try {
      const res = await onSubmitRevision(activeDetail.id, trimmed);
      if (!res.success) {
        setRevisionError(res.message);
        return;
      }

      if (res.item) {
        setSelectedDetail(res.item);
        setRevisionDraft(res.item.revisionNote || trimmed);
      }
      setRevisionSuccess(res.message);
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleClearRevision = async () => {
    if (!activeDetail || isAdmin || isActionLoading) return;
    setRevisionError("");
    setRevisionSuccess("");
    setIsActionLoading(true);
    try {
      const res = await onSubmitRevision(activeDetail.id, "");
      if (!res.success) {
        setRevisionError(res.message);
        return;
      }
      if (res.item) {
        setSelectedDetail(res.item);
      }
      setRevisionDraft("");
      setRevisionSuccess(res.message);
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleApproveRevisionAction = async (itemId: string) => {
    if (isAdmin || isActionLoading) return;
    setRevisionError("");
    setRevisionSuccess("");
    setIsActionLoading(true);
    try {
      const res = await onApproveRevision(itemId);
      if (!res.success) {
        setRevisionError(res.message);
        return;
      }
      if (res.item && selectedDetail?.id === itemId) {
        setSelectedDetail(res.item);
      }
      setHighlightedId(itemId);
      setRevisionSuccess(res.message);
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleConfirmUploadAction = async (itemId: string) => {
    if (!isAdmin || isActionLoading) return;
    setRevisionError("");
    setRevisionSuccess("");
    setIsActionLoading(true);
    try {
      const res = await onConfirmUpload(itemId);
      if (!res.success) {
        setRevisionError(res.message);
        return;
      }
      if (res.item && selectedDetail?.id === itemId) {
        setSelectedDetail(res.item);
      }
      setHighlightedId(itemId);
      setRevisionSuccess(res.message);
    } finally {
      setIsActionLoading(false);
    }
  };

  // =========================================================================
  // HALAMAN INPUT / EDIT HASIL SHOWCASE (KHUSUS ADMIN)
  // =========================================================================
  if (viewMode === "form" && isAdmin) {
    const pendingRevisionItem = editingItem?.revisionNote
      ? editingItem
      : selectedOrderId
        ? items.find(
            (i) => Boolean(i.revisionNote) && i.orderId === selectedOrderId,
          )
        : undefined;

    return (
      <div className="container-fluid px-3 px-lg-4 py-4 bg-white min-vh-100">
        <div
          className="card border rounded-2 shadow-xs bg-white mx-auto"
          style={{ maxWidth: "880px" }}
        >
          <div className="card-header bg-white border-bottom py-3 px-4 d-flex align-items-center justify-content-between">
            <h5 className="fw-bold mb-0 text-dark d-flex align-items-center gap-2">
              <FileCheck2 size={20} className="text-primary" />
              <span>
                {editingItem
                  ? "Edit Tautan Hasil Order"
                  : "Input Hasil Order ke Showcase"}
              </span>
            </h5>
          </div>

          <form onSubmit={handleSubmitForm} noValidate>
            <div className="card-body p-4">
              {formError && (
                <div className="alert alert-danger py-2 small mb-3">
                  {formError}
                </div>
              )}

              {pendingRevisionItem?.revisionNote && (
                <div className="alert alert-warning border-warning-subtle py-2.5 px-3 mb-3">
                  <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap mb-1">
                    <span className="fw-semibold small text-warning-emphasis d-inline-flex align-items-center gap-1.5">
                      <MessageSquare size={14} />
                      <span>
                        Catatan Revisi dari User (
                        {pendingRevisionItem.revisionBy || "User"})
                      </span>
                    </span>
                    {pendingRevisionItem.revisionUpdatedAt && (
                      <span
                        className="text-muted"
                        style={{ fontSize: "0.74rem" }}
                      >
                        {formatDateTimeIndo(
                          pendingRevisionItem.revisionUpdatedAt,
                        )}
                      </span>
                    )}
                  </div>
                  <div
                    className="small text-dark mb-1"
                    style={{ whiteSpace: "pre-wrap" }}
                  >
                    {pendingRevisionItem.revisionNote}
                  </div>
                  <div
                    className="text-warning-emphasis fw-medium"
                    style={{ fontSize: "0.74rem" }}
                  >
                    Saat Anda menyimpan/mengunggah hasil revisi ini, catatan
                    revisi otomatis hilang dan status order masuk ke Selesai,
                    lalu berubah menjadi Belum upload setelah User menyetujui
                    hingga Admin mengkonfirmasi sudah upload.
                  </div>
                </div>
              )}

              <div className="p-3 bg-light border rounded-2 mb-4">
                <label className="form-label fw-semibold small text-dark mb-1">
                  Pilih dari Data Order Produksi{" "}
                  <span className="text-danger">*</span>
                </label>
                <select
                  className="form-select form-select-sm"
                  value={selectedOrderId}
                  onChange={(e) => handleImportFromOrder(e.target.value)}
                  required={!editingItem}
                >
                  <option value="">-- Pilih Order Produksi --</option>
                  {sortedOrdersForImport.map((ord) => (
                    <option key={ord.id} value={ord.id}>
                      {ord.nomorOrder} — {ord.judul} ({ord.produk} •{" "}
                      {ord.namaPerusahaan})
                    </option>
                  ))}
                </select>
                <div className="form-text small">
                  Judul hasil order, kategori, produk, klien, dan PIC order
                  otomatis diambil dari data order produksi yang dipilih.
                </div>
              </div>

              <div className="row g-3">
                {/* Tipe Media */}
                <div className="col-12 col-md-4">
                  <label className="form-label fw-semibold small text-secondary">
                    Tipe Hasil Order <span className="text-danger">*</span>
                  </label>
                  <select
                    className="form-select"
                    value={formMediaType}
                    onChange={(e) =>
                      setFormMediaType(e.target.value as ShowcaseMediaType)
                    }
                  >
                    <option value="graphic">Graphic Design</option>
                    <option value="video">Video</option>
                  </select>
                </div>

                {/* Kategori */}
                <div className="col-12 col-md-4">
                  <label className="form-label fw-semibold small text-secondary">
                    Kategori Order
                  </label>
                  <select
                    className="form-select"
                    value={formKategori}
                    onChange={(e) =>
                      setFormKategori(e.target.value as OrderCategory)
                    }
                  >
                    <option value="reguler">Reguler</option>
                    <option value="non-reguler">Non-Reguler</option>
                  </select>
                </div>

                {/* Produk */}
                <div className="col-12 col-md-4">
                  <label className="form-label fw-semibold small text-secondary">
                    Produk
                  </label>
                  <select
                    className="form-select"
                    value={formProduk}
                    onChange={(e) => {
                      const nextProd = e.target.value as OrderProduct;
                      setFormProduk(nextProd);
                      setFormMediaType(
                        nextProd === "feed video" || nextProd === "reels"
                          ? "video"
                          : "graphic",
                      );
                    }}
                  >
                    <option value="desain promo">Desain Promo</option>
                    <option value="feed corousel">Feed Corousel</option>
                    <option value="feed video">Feed Video</option>
                    <option value="reels">Reels</option>
                  </select>
                </div>

                {/* Tanggal Input Hasil */}
                <div className="col-12 col-md-4">
                  <label className="form-label fw-semibold small text-secondary">
                    Tanggal Selesai / Input Hasil{" "}
                    <span className="text-danger">*</span>
                  </label>
                  <input
                    type="date"
                    className="form-control"
                    value={formUploadedAt}
                    onChange={(e) => setFormUploadedAt(e.target.value)}
                    required
                  />
                </div>

                {/* Klien / Nama Perusahaan */}
                <div className="col-12 col-md-4">
                  <label className="form-label fw-semibold small text-secondary">
                    Klien / Nama Perusahaan{" "}
                    <span className="text-danger">*</span>
                  </label>
                  <input
                    type="text"
                    className="form-control bg-light"
                    placeholder="Otomatis terisi dari Order Produksi..."
                    value={formPerusahaan}
                    readOnly
                    required
                  />
                </div>

                {/* Dikerjakan Oleh */}
                <div className="col-12 col-md-4">
                  <label className="form-label fw-semibold small text-secondary">
                    Dikerjakan Oleh
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Nama kreator / admin yang mengerjakan..."
                    value={formDikerjakanOleh}
                    onChange={(e) => setFormDikerjakanOleh(e.target.value)}
                  />
                </div>

                {/* Tautan (Link) Hasil Akhir Order */}
                <div className="col-12">
                  <label className="form-label fw-semibold small text-secondary">
                    Tautan (Link) Hasil Order{" "}
                    <span className="text-danger">*</span>
                  </label>
                  <div className="input-group">
                    <input
                      type="text"
                      className="form-control"
                      placeholder="https://drive.google.com/... atau tautan Canva, Capcut, YouTube, Instagram, TikTok, dsb."
                      value={formPostUrl}
                      onChange={(e) => setFormPostUrl(e.target.value)}
                      required
                    />
                    {formPostUrl && (
                      <button
                        type="button"
                        className="btn btn-outline-secondary"
                        title="Hapus tautan"
                        onClick={() => setFormPostUrl("")}
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>
                  <div className="form-text small">
                    Tautan hasil akhir Graphic Design atau Video yang akan
                    dilihat dan ditinjau oleh User.
                  </div>

                  {formPostUrl.trim() && (
                    <div className="mt-2 p-2 border rounded bg-light">
                      <div className="small text-muted mb-1">
                        Preview Tautan Hasil:
                      </div>
                      <div className="bg-white border rounded overflow-hidden">
                        <ShowcaseMediaPreview
                          key={`form__${formPostUrl}__${formMediaType}`}
                          mediaUrl={formPostUrl}
                          mediaType={formMediaType}
                          judul={formJudul}
                          mode="form"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Catatan Hasil Order untuk User */}
                <div className="col-12">
                  <label className="form-label fw-semibold small text-secondary">
                    Catatan Hasil untuk Ditinjau Perusahaan (Opsional)
                  </label>
                  <textarea
                    className="form-control"
                    rows={2}
                    placeholder="Tambahkan catatan singkat atau arahan peninjauan untuk Perusahaan..."
                    value={formCatatan}
                    onChange={(e) => setFormCatatan(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div className="card-footer bg-light border-top py-3 px-4 d-flex align-items-center justify-content-end flex-wrap gap-2">
              {formError && (
                <span className="text-danger small fw-medium me-auto">
                  {formError}
                </span>
              )}
              <button
                type="button"
                className="btn btn-secondary btn-sm px-3"
                onClick={() => {
                  setViewMode("list");
                  setEditingItem(null);
                  setSelectedDetail(null);
                }}
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="btn btn-primary btn-sm px-4 fw-bold shadow-sm"
              >
                {isSubmitting
                  ? "Menyimpan..."
                  : pendingRevisionItem
                    ? "Simpan & Kirim Hasil Revisi"
                    : editingItem
                      ? "Simpan Perubahan"
                      : "Simpan"}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // =========================================================================
  // HALAMAN DETAIL / PENINJAUAN HASIL SHOWCASE (ADMIN & USER)
  // =========================================================================
  if (viewMode === "detail" && activeDetail) {
    const detailUrl = normalizeExternalUrl(
      activeDetail.postUrl || activeDetail.mediaDataUrl || "",
    );

    return (
      <div className="container-fluid px-3 px-lg-4 py-4 bg-white min-vh-100">
        <div
          className="card border rounded-2 shadow-xs bg-white mx-auto"
          style={{ maxWidth: "900px" }}
        >
          <div className="card-header bg-white border-bottom py-3 d-flex align-items-center justify-content-between flex-wrap gap-2">
            <div className="d-flex align-items-center gap-2">
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-1"
                onClick={() => {
                  setSelectedDetail(null);
                  setViewMode("list");
                }}
              >
                <ArrowLeft size={16} />
                <span>Kembali</span>
              </button>
              <h5 className="fw-bold mb-0 text-dark ms-2">
                {activeDetail.judul}
              </h5>
            </div>

            <div className="d-flex align-items-center gap-2 flex-wrap">
              {!activeDetail.revisionNote &&
                activeDetail.revisionStage === "awaiting_user_approval" && (
                  <span className="badge bg-success-subtle text-success border border-success-subtle px-2.5 py-1.5 d-inline-flex align-items-center gap-1">
                    <span>Selesai • Tunggu Persetujuan User</span>
                  </span>
                )}
              {!activeDetail.revisionNote &&
                activeDetail.revisionStage ===
                  "user_approved_awaiting_upload" && (
                  <span className="badge bg-info-subtle text-info-emphasis border border-info-subtle px-2.5 py-1.5 d-inline-flex align-items-center gap-1">
                    <CheckCircle2 size={12} />
                    <span>Disetujui • Belum Upload</span>
                  </span>
                )}
              {!activeDetail.revisionNote &&
                activeDetail.revisionStage === "completed" && (
                  <span className="badge bg-success-subtle text-success border border-success-subtle px-2.5 py-1.5 d-inline-flex align-items-center gap-1">
                    <CheckCircle2 size={12} />
                    <span>Upload Selesai</span>
                  </span>
                )}
              {!activeDetail.revisionNote &&
                activeDetail.revisedAt &&
                !activeDetail.revisionStage && (
                  <span className="badge bg-success-subtle text-success border border-success-subtle px-2.5 py-1.5 d-inline-flex align-items-center gap-1">
                    <CheckCircle2 size={12} />
                    <span>Hasil Revisi</span>
                  </span>
                )}
              <span
                className={`badge ${getPlatformBadgeClass(activeDetail.platform)} px-2.5 py-1.5`}
              >
                {activeDetail.platform}
              </span>
              <span
                className={`badge ${
                  activeDetail.mediaType === "video"
                    ? "bg-primary text-white"
                    : "bg-success text-white"
                } px-2.5 py-1.5`}
              >
                {activeDetail.mediaType === "video"
                  ? "Video"
                  : "Graphic Design"}
              </span>
            </div>
          </div>

          <div className="card-body p-4">
            {!activeDetail.revisionNote &&
              activeDetail.revisionStage === "awaiting_user_approval" && (
                <div className="alert alert-secondary border-secondary-subtle py-2.5 px-3 mb-3 d-flex align-items-center justify-content-between flex-wrap gap-2 small">
                  <div>
                    <div className="fw-semibold text-dark">
                      {activeDetail.revisedAt
                        ? `Hasil revisi dikirim Admin (${formatDateTimeIndo(activeDetail.revisedAt)}) — Status: Selesai`
                        : "Hasil Order diinput ke Showcase"}
                    </div>
                    <div className="text-muted" style={{ fontSize: "0.78rem" }}>
                      {isAdmin
                        ? "Menunggu User menyetujui hasil (status menjadi Belum upload hingga Admin mengkonfirmasi sudah upload) atau mengirimkan catatan revisi."
                        : activeDetail.revisedAt
                          ? 'Silakan tinjau hasil revisi. Tekan "Setujui Hasil Revisi" jika sudah sesuai agar status menjadi Belum upload, atau kirim catatan revisi baru di bawah jika masih perlu perbaikan.'
                          : 'Silakan tinjau hasil Order. Tekan "Setujui Hasil" jika sudah sesuai agar berlanjut ke tahap Belum upload, atau kirim catatan revisi di bawah jika perlu perbaikan.'}
                    </div>
                  </div>
                  {!isAdmin && (
                    <button
                      type="button"
                      className="btn btn-success btn-sm fw-semibold d-inline-flex align-items-center gap-1.5"
                      onClick={() =>
                        handleApproveRevisionAction(activeDetail.id)
                      }
                    >
                      <CheckCircle2 size={14} />
                      <span>
                        {activeDetail.revisedAt
                          ? "Setujui Hasil Revisi"
                          : "Setujui Hasil"}
                      </span>
                    </button>
                  )}
                </div>
              )}

            {!activeDetail.revisionNote &&
              activeDetail.revisionStage ===
                "user_approved_awaiting_upload" && (
                <div className="alert alert-info border-info-subtle py-2.5 px-3 mb-3 d-flex align-items-center justify-content-between flex-wrap gap-2 small">
                  <div>
                    <div className="fw-semibold text-info-emphasis">
                      Hasil revisi telah disetujui (
                      {activeDetail.userApprovedBy || "User"})
                    </div>
                    <div className="text-muted" style={{ fontSize: "0.78rem" }}>
                      {isAdmin
                        ? "User sudah menyetujui hasil revisi. Silakan konfirmasi jika sudah upload agar proses dinyatakan Selesai."
                        : `Disetujui pada ${activeDetail.userApprovedAt ? formatDateTimeIndo(activeDetail.userApprovedAt) : "-"}. Menunggu Admin mengkonfirmasi sudah upload agar proses dinyatakan Selesai.`}
                    </div>
                  </div>
                  {isAdmin && (
                    <button
                      type="button"
                      className="btn btn-success btn-sm fw-semibold d-inline-flex align-items-center gap-1.5"
                      onClick={() => handleConfirmUploadAction(activeDetail.id)}
                    >
                      <Upload size={14} />
                      <span>Konfirmasi Sudah Upload</span>
                    </button>
                  )}
                </div>
              )}

            {!activeDetail.revisionNote &&
              activeDetail.revisionStage === "completed" && (
                <div className="alert alert-success border-success-subtle py-2.5 px-3 mb-3 d-flex align-items-center gap-2 small">
                  <CheckCircle2
                    size={16}
                    className="text-success flex-shrink-0"
                  />
                  <span>
                    Hasil revisi telah disetujui{" "}
                    <strong>{activeDetail.userApprovedBy || "User"}</strong> dan
                    dikonfirmasi sudah upload oleh{" "}
                    <strong>
                      {activeDetail.adminUploadConfirmedBy || "Admin"}
                    </strong>
                    {activeDetail.adminUploadConfirmedAt
                      ? ` pada ${formatDateTimeIndo(activeDetail.adminUploadConfirmedAt)}`
                      : ""}
                    . Proses dinyatakan <strong>Selesai</strong>.
                  </span>
                </div>
              )}

            {!activeDetail.revisionNote &&
              activeDetail.revisedAt &&
              !activeDetail.revisionStage && (
                <div className="alert alert-success border-success-subtle py-2 px-3 mb-3 d-flex align-items-center gap-2 small">
                  <CheckCircle2
                    size={16}
                    className="text-success flex-shrink-0"
                  />
                  <span>
                    Hasil revisi terbaru telah diunggah Admin pada{" "}
                    <strong>
                      {formatDateTimeIndo(activeDetail.revisedAt)}
                    </strong>
                    .
                  </span>
                </div>
              )}
            {/* Preview Media */}
            <div className="mb-4 border rounded-2 overflow-hidden bg-light text-center">
              <ShowcaseMediaPreview
                key={`detail__${detailUrl}__${activeDetail.mediaType}`}
                mediaUrl={detailUrl}
                mediaType={activeDetail.mediaType}
                judul={activeDetail.judul}
                mode="detail"
              />
            </div>

            {/* Metadata Grid */}
            <div className="px-3 mb-3 row g-3 mx-0">
              <div className="col-12 col-md-4">
                <span className="text-muted small d-block">
                  Kategori / Produk:
                </span>
                <strong className="text-uppercase text-primary small">
                  {activeDetail.kategori} - {activeDetail.produk}
                </strong>
              </div>
              <div className="col-12 col-md-4">
                <span className="text-muted small d-block">No. Order:</span>
                <strong className="text-dark small">
                  {activeDetail.nomorOrder || "- (Manual)"}
                </strong>
              </div>
              <div className="col-12 col-md-4">
                <span className="text-muted small d-block">
                  Tanggal Input Hasil:
                </span>
                <strong className="text-dark small">
                  {formatDateIndo(activeDetail.uploadedAt)}
                </strong>
              </div>
            </div>

            <div className="p-3 bg-light rounded-2 mb-3 row g-3 mx-0">
              <div className="col-12 col-md-4">
                <span className="text-muted small d-block">
                  Klien / Nama Perusahaan:
                </span>
                <strong className="text-dark small">
                  {activeDetail.namaPerusahaan}
                </strong>
              </div>
              <div className="col-12 col-md-4">
                <span className="text-muted small d-block">
                  Dikerjakan Oleh:
                </span>
                <strong className="text-dark small">
                  {activeDetail.dikerjakanOleh || "-"}
                </strong>
              </div>
              <div className="col-12 col-md-4">
                <span className="text-muted small d-block">Diinput Oleh:</span>
                <strong className="text-dark small">
                  {activeDetail.publishedBy}
                </strong>
              </div>
            </div>

            {activeDetail.caption && (
              <div className="p-3 bg-light border rounded-2 mb-3">
                <span className="text-muted small d-block mb-1">
                  Catatan Hasil Order:
                </span>
                <div
                  className="small text-dark"
                  style={{ whiteSpace: "pre-wrap" }}
                >
                  {activeDetail.caption}
                </div>
              </div>
            )}

            {/* Tautan Hasil Order untuk User */}
            {detailUrl && (
              <div className="p-3 bg-white border rounded-2 mb-3">
                <div className="d-flex align-items-center justify-content-between mb-1 flex-wrap gap-2">
                  <span className="text-muted small fw-semibold">
                    Tautan (Link) Hasil Akhir Order:
                  </span>
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm py-0.5 px-2 d-inline-flex align-items-center gap-1"
                    onClick={() => handleCopyLink(activeDetail.id, detailUrl)}
                  >
                    {copiedId === activeDetail.id ? (
                      <>
                        <Check size={13} className="text-success" />
                        <span className="text-success">Tersalin</span>
                      </>
                    ) : (
                      <>
                        <Copy size={13} />
                        <span>Salin Tautan</span>
                      </>
                    )}
                  </button>
                </div>
                <a
                  href={detailUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="small text-primary text-break d-inline-flex align-items-center gap-1.5 fw-medium"
                >
                  <ExternalLink size={13} className="flex-shrink-0" />
                  <span>{detailUrl}</span>
                </a>
              </div>
            )}

            {/* Bagian Catatan Revisi (User Input -> Dilihat Admin) */}
            <div className="p-3 border rounded-2 bg-light">
              <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-2">
                <h6 className="fw-bold small mb-0 text-dark d-flex align-items-center gap-1.5">
                  <MessageSquare size={15} className="text-warning-emphasis" />
                  <span>
                    {isAdmin
                      ? "Catatan Revisi dari Perusahaan"
                      : "Catatan Revisi untuk Admin"}
                  </span>
                </h6>
                {activeDetail.revisionUpdatedAt && (
                  <span className="text-muted" style={{ fontSize: "0.75rem" }}>
                    Diperbarui:{" "}
                    {formatDateTimeIndo(activeDetail.revisionUpdatedAt)}
                    {activeDetail.revisionBy
                      ? ` • oleh ${activeDetail.revisionBy}`
                      : ""}
                  </span>
                )}
              </div>

              {isAdmin ? (
                activeDetail.revisionNote ? (
                  <div className="p-3 bg-warning-subtle border border-warning-subtle rounded-2">
                    <div
                      className="small text-dark"
                      style={{ whiteSpace: "pre-wrap" }}
                    >
                      {activeDetail.revisionNote}
                    </div>
                  </div>
                ) : (
                  <div className="p-2.5 bg-white border rounded-2 small text-muted">
                    Belum ada catatan revisi yang dimasukkan oleh User untuk
                    hasil showcase ini.
                  </div>
                )
              ) : (
                <div>
                  {activeDetail.revisionNote && (
                    <div className="p-2.5 bg-warning-subtle border border-warning-subtle rounded-2 mb-3">
                      <div
                        className="fw-semibold text-warning-emphasis mb-1"
                        style={{ fontSize: "0.76rem" }}
                      >
                        Catatan Revisi Tersimpan (dapat dilihat oleh Admin):
                      </div>
                      <div
                        className="small text-dark"
                        style={{ whiteSpace: "pre-wrap" }}
                      >
                        {activeDetail.revisionNote}
                      </div>
                    </div>
                  )}

                  {revisionError && (
                    <div className="alert alert-danger py-2 small mb-2">
                      {revisionError}
                    </div>
                  )}
                  {revisionSuccess && (
                    <div className="alert alert-success py-2 small mb-2 d-flex align-items-center gap-1.5">
                      <CheckCircle2 size={15} className="flex-shrink-0" />
                      <span>{revisionSuccess}</span>
                    </div>
                  )}

                  <form onSubmit={handleSaveRevision}>
                    <textarea
                      className="form-control form-control-sm mb-2 bg-white"
                      rows={3}
                      placeholder="Masukkan catatan revisi hasil order (contoh: warna, teks, durasi, atau bagian yang perlu diperbaiki)..."
                      value={revisionDraft}
                      onChange={(e) => {
                        setRevisionDraft(e.target.value);
                        if (revisionError) setRevisionError("");
                        if (revisionSuccess) setRevisionSuccess("");
                      }}
                    />
                    <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
                      <div className="d-flex align-items-center gap-2">
                        {activeDetail.revisionNote && (
                          <button
                            type="button"
                            className="btn btn-outline-danger btn-sm px-2.5"
                            onClick={handleClearRevision}
                          >
                            Hapus Revisi
                          </button>
                        )}
                        <button
                          type="submit"
                          className="btn btn-warning text-dark btn-sm fw-semibold px-3 d-inline-flex align-items-center gap-1.5"
                        >
                          <Send size={13} />
                          <span>
                            {activeDetail.revisionNote
                              ? "Perbarui Catatan Revisi"
                              : "Kirim"}
                          </span>
                        </button>
                      </div>
                    </div>
                  </form>
                </div>
              )}
            </div>
          </div>

          {(isAdmin || detailUrl) && (
            <div className="card-footer bg-light border-top py-3 px-4 d-flex justify-content-end align-items-center flex-wrap gap-2">
              {isAdmin && (
                <button
                  type="button"
                  className="btn btn-outline-primary btn-sm d-inline-flex align-items-center gap-1"
                  onClick={() => openEditForm(activeDetail)}
                >
                  <Edit size={14} />
                  <span>Edit</span>
                </button>
              )}

              {detailUrl && (
                <a
                  href={detailUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-primary btn-sm fw-bold d-inline-flex align-items-center gap-1.5"
                >
                  <ExternalLink size={14} />
                  <span>Buka Tautan</span>
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // HALAMAN UTAMA SHOWCASE (DAFTAR HASIL ORDER ADMIN UNTUK USER)
  // =========================================================================
  return (
    <div className="container-fluid px-3 px-lg-4 py-4 bg-white min-vh-100">
      {/* Header Title & Admin Add Button */}
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-2 pb-3 mb-3 border-bottom">
        <div>
          <h4 className="fw-bold mb-0 text-dark d-flex align-items-center gap-2">
            <Images size={22} className="text-primary" />
            <span>Showcase Hasil Order</span>
          </h4>
          <span className="text-muted small">
            Menampilkan hasil akhir order Graphic Design &amp; Video melalui
            tautan (link) yang diinput Admin untuk dapat diakses dan ditinjau
            oleh Perusahaan.
          </span>
        </div>

        {isAdmin && (
          <button
            type="button"
            className="btn btn-primary btn-sm fw-semibold px-3 py-2 shadow-xs d-inline-flex align-items-center gap-1.5"
            onClick={openCreateForm}
          >
            <PlusCircle size={16} />
            <span>Tambah Hasil Showcase</span>
          </button>
        )}
      </div>

      {/* Filter Bar & Counters */}
      <div className="card border rounded-2 mb-4 bg-white shadow-xs">
        <div className="card-body p-3">
          <div className="row g-2 align-items-center justify-content-between">
            <div className="col-12 col-xl-8">
              <div className="d-flex flex-wrap align-items-center gap-2">
                <div style={{ minWidth: "145px" }}>
                  <select
                    className="form-select form-select-sm"
                    value={mediaTypeFilter}
                    onChange={(e) =>
                      setMediaTypeFilter(
                        e.target.value as "all" | ShowcaseMediaType,
                      )
                    }
                  >
                    <option value="all">- Semua Tipe Hasil -</option>
                    <option value="graphic">Graphic Design</option>
                    <option value="video">Video</option>
                  </select>
                </div>

                <div style={{ minWidth: "145px" }}>
                  <select
                    className="form-select form-select-sm"
                    value={platformFilter}
                    onChange={(e) => setPlatformFilter(e.target.value)}
                  >
                    <option value="all">- Semua Sumber -</option>
                    {PLATFORMS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>

                <div style={{ minWidth: "140px" }}>
                  <select
                    className="form-select form-select-sm"
                    value={produkFilter}
                    onChange={(e) => setProdukFilter(e.target.value)}
                  >
                    <option value="all">- Semua Produk -</option>
                    <option value="desain promo">Desain Promo</option>
                    <option value="feed corousel">Feed Corousel</option>
                    <option value="feed video">Feed Video</option>
                    <option value="reels">Reels</option>
                  </select>
                </div>

                <div className="flex-grow-1" style={{ minWidth: "160px" }}>
                  <div className="input-group input-group-sm">
                    <span className="input-group-text bg-light border-end-0">
                      <Search size={14} className="text-muted" />
                    </span>
                    <input
                      type="text"
                      className="form-control border-start-0"
                      placeholder="Cari judul, no order, klien, PIC..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  className="btn btn-outline-secondary btn-sm d-flex align-items-center justify-content-center px-2.5 py-1.5 bg-white"
                  title="Reset Filter"
                  onClick={handleResetFilters}
                >
                  <RotateCcw size={15} />
                </button>
              </div>
            </div>

            {/* Numeric Counters */}
            <div className="col-12 col-xl-4">
              <div className="d-flex align-items-center justify-content-start justify-content-xl-end gap-2 text-center mt-2 mt-xl-0 flex-wrap">
                <div
                  role="button"
                  tabIndex={0}
                  className={`px-2 py-1 rounded ${
                    mediaTypeFilter === "all"
                      ? "bg-light border border-secondary-subtle"
                      : ""
                  }`}
                  style={{ cursor: "pointer", userSelect: "none" }}
                  onClick={() => setMediaTypeFilter("all")}
                  onKeyDown={(e) =>
                    e.key === "Enter" && setMediaTypeFilter("all")
                  }
                >
                  <div className="fw-bold fs-5 text-dark lh-1">
                    {totalCount}
                  </div>
                  <div
                    className="text-secondary small mt-0.5"
                    style={{ fontSize: "0.72rem" }}
                  >
                    Total Hasil
                  </div>
                </div>

                <div
                  role="button"
                  tabIndex={0}
                  className={`px-2 py-1 rounded ${
                    mediaTypeFilter === "graphic"
                      ? "bg-success-subtle border border-success"
                      : ""
                  }`}
                  style={{ cursor: "pointer", userSelect: "none" }}
                  onClick={() =>
                    setMediaTypeFilter(
                      mediaTypeFilter === "graphic" ? "all" : "graphic",
                    )
                  }
                  onKeyDown={(e) =>
                    e.key === "Enter" &&
                    setMediaTypeFilter(
                      mediaTypeFilter === "graphic" ? "all" : "graphic",
                    )
                  }
                >
                  <div className="fw-bold fs-5 text-success lh-1">
                    {graphicCount}
                  </div>
                  <div
                    className="text-secondary small mt-0.5"
                    style={{ fontSize: "0.72rem" }}
                  >
                    Graphic Design
                  </div>
                </div>

                <div
                  role="button"
                  tabIndex={0}
                  className={`px-2 py-1 rounded ${
                    mediaTypeFilter === "video"
                      ? "bg-primary-subtle border border-primary"
                      : ""
                  }`}
                  style={{ cursor: "pointer", userSelect: "none" }}
                  onClick={() =>
                    setMediaTypeFilter(
                      mediaTypeFilter === "video" ? "all" : "video",
                    )
                  }
                  onKeyDown={(e) =>
                    e.key === "Enter" &&
                    setMediaTypeFilter(
                      mediaTypeFilter === "video" ? "all" : "video",
                    )
                  }
                >
                  <div className="fw-bold fs-5 text-primary lh-1">
                    {videoCount}
                  </div>
                  <div
                    className="text-secondary small mt-0.5"
                    style={{ fontSize: "0.72rem" }}
                  >
                    Video
                  </div>
                </div>

                {/* Toggle Tampilan Grid / List */}
                <div
                  className="btn-group btn-group-sm ms-xl-1"
                  role="group"
                  aria-label="Mode tampilan Showcase"
                >
                  <button
                    type="button"
                    className={`btn d-inline-flex align-items-center gap-1 fw-semibold ${
                      displayLayout === "grid"
                        ? "btn-primary"
                        : "btn-outline-secondary bg-white"
                    }`}
                    title="Tampilan Grid"
                    onClick={() => setDisplayLayout("grid")}
                  >
                    <LayoutGrid size={14} />
                    <span>Grid</span>
                  </button>
                  <button
                    type="button"
                    className={`btn d-inline-flex align-items-center gap-1 fw-semibold ${
                      displayLayout === "list"
                        ? "btn-primary"
                        : "btn-outline-secondary bg-white"
                    }`}
                    title="Tampilan List"
                    onClick={() => setDisplayLayout("list")}
                  >
                    <List size={14} />
                    <span>List</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Empty State or Grid */}
      {filteredItems.length === 0 ? (
        <div className="card border rounded-2 bg-light text-center py-5 px-3">
          <div className="d-flex flex-column align-items-center justify-content-center gap-2">
            <FileCheck2 size={36} className="text-secondary opacity-75" />
            <h6 className="fw-bold text-dark mb-0">
              {items.length === 0
                ? "Belum ada hasil order di Showcase"
                : "Tidak ada hasil showcase yang cocok dengan filter"}
            </h6>
            <p className="small text-muted mb-2" style={{ maxWidth: "480px" }}>
              {items.length === 0
                ? isAdmin
                  ? "Tambahkan tautan (link) hasil order Graphic Design atau Video agar dapat dilihat dan ditinjau oleh User."
                  : "Belum ada tautan hasil akhir order order yang diinput oleh Admin untuk ditinjau."
                : "Coba ubah kata kunci pencarian atau tekan tombol Reset untuk melihat semua hasil showcase."}
            </p>
            {items.length > 0 && (
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm px-3"
                onClick={handleResetFilters}
              >
                Reset Filter
              </button>
            )}
          </div>
        </div>
      ) : displayLayout === "list" ? (
        <div className="card border rounded-2 bg-white shadow-xs overflow-hidden">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0 small">
              <thead className="text-center align-middle text-secondary">
                <tr>
                  <th className="py-2.5 px-3" style={{ width: "48px" }}>
                    No.
                  </th>
                  <th className="py-2.5 px-3">Judul &amp; Order</th>
                  <th className="py-2.5 px-3">Klien &amp; PIC</th>
                  <th className="py-2.5 px-3">Sumber &amp; Status</th>
                  <th className="py-2.5 px-3">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {paginatedItems.map((item, idx) => {
                  const targetUrl = normalizeExternalUrl(
                    item.postUrl || item.mediaDataUrl || "",
                  );

                  return (
                    <tr
                      key={item.id}
                      className={
                        highlightedId === item.id ? "table-success" : undefined
                      }
                    >
                      <td className="px-3 text-muted fw-semibold">
                        {slideStartIndex + idx + 1}
                      </td>
                      <td
                        className="px-3"
                        style={{ minWidth: "220px", maxWidth: "320px" }}
                      >
                        <div className="d-flex align-items-center gap-1 flex-wrap mb-1">
                          <span
                            className={`badge ${
                              item.mediaType === "video"
                                ? "bg-primary text-white"
                                : "bg-success text-white"
                            } d-inline-flex align-items-center gap-1`}
                            style={{ fontSize: "0.62rem" }}
                          >
                            {item.mediaType === "video" ? (
                              <Video size={10} />
                            ) : (
                              <ImageIcon size={10} />
                            )}
                            <span>
                              {item.mediaType === "video" ? "Video" : "Desain"}
                            </span>
                          </span>
                          <span
                            className="badge bg-primary-subtle text-primary border border-primary-subtle text-uppercase"
                            style={{ fontSize: "0.62rem" }}
                          >
                            {item.kategori} - {item.produk}
                          </span>
                          {item.nomorOrder && (
                            <span
                              className="badge bg-light text-dark border"
                              style={{ fontSize: "0.62rem" }}
                            >
                              {item.nomorOrder}
                            </span>
                          )}
                        </div>
                        <div
                          className="fw-bold text-primary text-uppercase"
                          style={{ cursor: "pointer", lineHeight: 1.3 }}
                          onClick={() => openDetailView(item)}
                        >
                          {item.judul}
                        </div>
                        {item.caption && (
                          <div
                            className="text-secondary text-truncate mt-0.5"
                            style={{ fontSize: "0.73rem" }}
                          >
                            {item.caption}
                          </div>
                        )}
                        {item.revisionNote && (
                          <div
                            className="mt-1 px-2 py-1 rounded bg-warning-subtle border border-warning-subtle text-dark"
                            style={{ fontSize: "0.72rem", cursor: "pointer" }}
                            onClick={() => openDetailView(item)}
                          >
                            <span className="fw-semibold text-warning-emphasis">
                              Revisi
                              {item.revisionBy ? ` (${item.revisionBy})` : ""}:
                            </span>{" "}
                            {item.revisionNote}
                          </div>
                        )}
                      </td>
                      <td className="px-3" style={{ minWidth: "170px" }}>
                        <div className="fw-semibold text-dark d-flex align-items-center gap-1">
                          <Building2
                            size={12}
                            className="text-secondary flex-shrink-0"
                          />
                          <span>{item.namaPerusahaan}</span>
                        </div>
                        {item.dikerjakanOleh && (
                          <div
                            className="text-muted d-flex align-items-center gap-1 mt-0.5"
                            style={{ fontSize: "0.74rem" }}
                          >
                            <UserIcon
                              size={11}
                              className="text-secondary flex-shrink-0"
                            />
                            <span>{item.dikerjakanOleh}</span>
                          </div>
                        )}
                        <div
                          className="text-muted d-flex align-items-center gap-1 mt-0.5"
                          style={{ fontSize: "0.74rem" }}
                        >
                          <Calendar
                            size={11}
                            className="text-secondary flex-shrink-0"
                          />
                          <span>{formatDateIndo(item.uploadedAt)}</span>
                        </div>
                      </td>
                      <td
                        className="px-3"
                        style={{ minWidth: "175px", maxWidth: "240px" }}
                      >
                        <div className="d-flex align-items-center gap-1 flex-wrap mb-1">
                          <span
                            className={`badge ${getPlatformBadgeClass(item.platform)}`}
                            style={{ fontSize: "0.64rem" }}
                          >
                            {item.platform}
                          </span>
                          {highlightedId === item.id && (
                            <span
                              className="badge bg-success-subtle text-success border border-success-subtle d-inline-flex align-items-center gap-1"
                              style={{ fontSize: "0.64rem" }}
                            >
                              <CheckCircle2 size={10} />
                              <span>Tersimpan</span>
                            </span>
                          )}
                          {!item.revisionNote &&
                            item.revisionStage === "awaiting_user_approval" && (
                              <span
                                className="badge bg-success-subtle text-success border border-success-subtle"
                                style={{ fontSize: "0.64rem" }}
                              >
                                Selesai • Tunggu ACC
                              </span>
                            )}
                          {!item.revisionNote &&
                            item.revisionStage ===
                              "user_approved_awaiting_upload" && (
                              <span
                                className="badge bg-info-subtle text-info-emphasis border border-info-subtle d-inline-flex align-items-center gap-1"
                                style={{ fontSize: "0.64rem" }}
                              >
                                <CheckCircle2 size={10} />
                                <span>ACC • Belum Upload</span>
                              </span>
                            )}
                          {!item.revisionNote &&
                            item.revisionStage === "completed" && (
                              <span
                                className="badge bg-success-subtle text-success border border-success-subtle d-inline-flex align-items-center gap-1"
                                style={{ fontSize: "0.64rem" }}
                              >
                                <CheckCircle2 size={10} />
                                <span>Selesai Upload</span>
                              </span>
                            )}
                          {!item.revisionNote &&
                            item.revisedAt &&
                            !item.revisionStage && (
                              <span
                                className="badge bg-success-subtle text-success border border-success-subtle d-inline-flex align-items-center gap-1"
                                style={{ fontSize: "0.64rem" }}
                              >
                                <CheckCircle2 size={10} />
                                <span>Hasil Revisi</span>
                              </span>
                            )}
                          {item.revisionNote && (
                            <span
                              className="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle d-inline-flex align-items-center gap-1"
                              style={{ fontSize: "0.64rem" }}
                            >
                              <MessageSquare size={10} />
                              <span>Revisi</span>
                            </span>
                          )}
                        </div>
                        {targetUrl && (
                          <div className="d-flex align-items-center gap-1">
                            <Link2
                              size={11}
                              className="text-primary flex-shrink-0"
                            />
                            <a
                              href={targetUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-primary text-decoration-none text-truncate d-inline-block"
                              style={{ maxWidth: "190px", fontSize: "0.73rem" }}
                              title={targetUrl}
                            >
                              {targetUrl}
                            </a>
                          </div>
                        )}
                      </td>
                      <td
                        className="px-3 text-end"
                        style={{ minWidth: "220px" }}
                      >
                        <div className="d-inline-flex align-items-center justify-content-end gap-1 flex-wrap">
                          <button
                            type="button"
                            className="btn btn-outline-secondary btn-sm py-0.5 px-2 d-inline-flex align-items-center gap-1"
                            style={{ fontSize: "0.72rem" }}
                            title="Tinjau Detail"
                            onClick={() => openDetailView(item)}
                          >
                            <Eye size={12} />
                            <span>Detail</span>
                          </button>

                          {!isAdmin && (
                            <button
                              type="button"
                              className="btn btn-outline-warning text-dark btn-sm py-0.5 px-2 d-inline-flex align-items-center gap-1 fw-medium"
                              style={{ fontSize: "0.72rem" }}
                              title={
                                item.revisionNote
                                  ? "Edit Catatan Revisi"
                                  : "Tambah Catatan Revisi"
                              }
                              onClick={() => openDetailView(item)}
                            >
                              <MessageSquare size={12} />
                              <span>
                                {item.revisionNote ? "Edit Revisi" : "Revisi"}
                              </span>
                            </button>
                          )}

                          {!isAdmin &&
                            !item.revisionNote &&
                            item.revisionStage === "awaiting_user_approval" && (
                              <button
                                type="button"
                                className="btn btn-success btn-sm py-0.5 px-2 d-inline-flex align-items-center gap-1 fw-semibold"
                                style={{ fontSize: "0.72rem" }}
                                title="Setujui Hasil Revisi"
                                onClick={() =>
                                  handleApproveRevisionAction(item.id)
                                }
                              >
                                <CheckCircle2 size={12} />
                                <span>Setujui</span>
                              </button>
                            )}

                          {isAdmin &&
                            !item.revisionNote &&
                            item.revisionStage ===
                              "user_approved_awaiting_upload" && (
                              <button
                                type="button"
                                className="btn btn-success btn-sm py-0.5 px-2 d-inline-flex align-items-center gap-1 fw-semibold"
                                style={{ fontSize: "0.72rem" }}
                                title="Konfirmasi Sudah Upload agar Proses Selesai"
                                onClick={() =>
                                  handleConfirmUploadAction(item.id)
                                }
                              >
                                <Upload size={12} />
                                <span>ACC Upload</span>
                              </button>
                            )}

                          {targetUrl && (
                            <a
                              href={targetUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn btn-primary btn-sm py-0.5 px-2 d-inline-flex align-items-center gap-1 fw-semibold"
                              style={{ fontSize: "0.72rem" }}
                              title="Buka Tautan"
                            >
                              <ExternalLink size={12} />
                              <span>Link</span>
                            </a>
                          )}

                          {isAdmin &&
                            (confirmDeleteId === item.id ? (
                              <>
                                <button
                                  type="button"
                                  className="btn btn-danger btn-sm py-0.5 px-2 fw-semibold"
                                  style={{ fontSize: "0.72rem" }}
                                  onClick={() => {
                                    onDeleteShowcase(item.id);
                                    setConfirmDeleteId(null);
                                  }}
                                >
                                  Hapus
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-outline-secondary btn-sm py-0.5 px-2"
                                  style={{ fontSize: "0.72rem" }}
                                  onClick={() => setConfirmDeleteId(null)}
                                >
                                  Batal
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  className="btn btn-outline-primary btn-sm p-1"
                                  title="Edit Showcase"
                                  onClick={() => openEditForm(item)}
                                >
                                  <Edit size={13} />
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-outline-danger btn-sm p-1"
                                  title="Hapus Showcase"
                                  onClick={() => setConfirmDeleteId(item.id)}
                                >
                                  <Trash2 size={13} />
                                </button>
                              </>
                            ))}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="row row-cols-2 row-cols-sm-3 row-cols-md-5 g-2">
          {paginatedItems.map((item) => {
            const targetUrl = normalizeExternalUrl(
              item.postUrl || item.mediaDataUrl || "",
            );

            return (
              <div key={item.id} className="col">
                <div
                  className={`card h-100 rounded-2 shadow-xs bg-white overflow-hidden d-flex flex-column ${
                    highlightedId === item.id
                      ? "border border-success border-2"
                      : "border"
                  }`}
                >
                  {/* Preview Area */}
                  <div
                    className="position-relative bg-dark border-bottom d-flex align-items-center justify-content-center overflow-hidden"
                    style={{
                      height: "148px",
                      cursor: "pointer",
                      userSelect: "none",
                    }}
                    onClick={() => openDetailView(item)}
                  >
                    <ShowcaseMediaPreview
                      key={`card__${targetUrl}__${item.mediaType}`}
                      mediaUrl={targetUrl}
                      mediaType={item.mediaType}
                      judul={item.judul}
                      mode="card"
                    />

                    {/* Overlay gradasi atas agar badge selalu kontras di semua platform */}
                    <div
                      className="position-absolute top-0 start-0 w-100"
                      style={{
                        height: "42px",
                        background:
                          "linear-gradient(to bottom, rgba(0,0,0,0.58), rgba(0,0,0,0))",
                        pointerEvents: "none",
                        zIndex: 1,
                      }}
                    />

                    {/* Badge Tipe Hasil */}
                    <span
                      className={`position-absolute top-0 start-0 m-1.5 badge ${
                        item.mediaType === "video"
                          ? "bg-primary text-white"
                          : "bg-success text-white"
                      } d-inline-flex align-items-center gap-1 shadow-xs px-1.5 py-0.5`}
                      style={{ fontSize: "0.6rem", zIndex: 2 }}
                    >
                      {item.mediaType === "video" ? (
                        <Video size={9} />
                      ) : (
                        <ImageIcon size={9} />
                      )}
                      <span>
                        {item.mediaType === "video" ? "Video" : "Desain"}
                      </span>
                    </span>

                    {/* Badge Sumber Tautan */}
                    <span
                      className={`position-absolute top-0 end-0 m-1.5 badge ${getPlatformBadgeClass(
                        item.platform,
                      )} shadow-xs px-1.5 py-0.5`}
                      style={{ fontSize: "0.6rem", zIndex: 2 }}
                    >
                      {item.platform}
                    </span>
                  </div>

                  {/* Card Body */}
                  <div className="card-body p-2 d-flex flex-column flex-grow-1">
                    <div className="d-flex align-items-center justify-content-between gap-1 mb-1 flex-wrap">
                      <span
                        className="btn btn-outline-primary btn-sm py-0 px-1 fw-semibold text-uppercase text-truncate"
                        style={{
                          fontSize: "0.58rem",
                          pointerEvents: "none",
                          maxWidth: "100%",
                        }}
                      >
                        {item.kategori} - {item.produk}
                      </span>
                      <div className="d-flex align-items-center gap-1 flex-wrap">
                        {highlightedId === item.id && (
                          <span
                            className="badge bg-success-subtle text-success border border-success-subtle d-inline-flex align-items-center gap-0.5 px-1 py-0"
                            style={{ fontSize: "0.56rem" }}
                          >
                            <CheckCircle2 size={9} />
                            <span>Tersimpan</span>
                          </span>
                        )}
                        {!item.revisionNote &&
                          item.revisionStage === "awaiting_user_approval" && (
                            <span
                              className="badge bg-success-subtle text-success border border-success-subtle d-inline-flex align-items-center gap-0.5 px-1 py-0"
                              style={{ fontSize: "0.56rem" }}
                            >
                              <span>Selesai • Tunggu ACC</span>
                            </span>
                          )}
                        {!item.revisionNote &&
                          item.revisionStage ===
                            "user_approved_awaiting_upload" && (
                            <span
                              className="badge bg-info-subtle text-info-emphasis border border-info-subtle d-inline-flex align-items-center gap-0.5 px-1 py-0"
                              style={{ fontSize: "0.56rem" }}
                            >
                              <CheckCircle2 size={9} />
                              <span>ACC • Belum Upload</span>
                            </span>
                          )}
                        {!item.revisionNote &&
                          item.revisionStage === "completed" && (
                            <span
                              className="badge bg-success-subtle text-success border border-success-subtle d-inline-flex align-items-center gap-0.5 px-1 py-0"
                              style={{ fontSize: "0.56rem" }}
                            >
                              <CheckCircle2 size={9} />
                              <span>Selesai Upload</span>
                            </span>
                          )}
                        {!item.revisionNote &&
                          item.revisedAt &&
                          !item.revisionStage && (
                            <span
                              className="badge bg-success-subtle text-success border border-success-subtle d-inline-flex align-items-center gap-0.5 px-1 py-0"
                              style={{ fontSize: "0.56rem" }}
                            >
                              <CheckCircle2 size={9} />
                              <span>Hasil Revisi</span>
                            </span>
                          )}
                        {item.revisionNote && (
                          <span
                            className="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle d-inline-flex align-items-center gap-0.5 px-1 py-0"
                            style={{ fontSize: "0.56rem" }}
                          >
                            <MessageSquare size={9} />
                            <span>Revisi</span>
                          </span>
                        )}
                        {item.nomorOrder && (
                          <span
                            className="badge bg-light text-dark border px-1 py-0"
                            style={{ fontSize: "0.58rem" }}
                          >
                            {item.nomorOrder}
                          </span>
                        )}
                      </div>
                    </div>

                    <h6
                      className="fw-bold text-primary text-uppercase mb-1"
                      style={{
                        cursor: "pointer",
                        fontSize: "0.74rem",
                        lineHeight: 1.2,
                        display: "-webkit-box",
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: "vertical",
                        overflow: "hidden",
                      }}
                      title={item.judul}
                      onClick={() => openDetailView(item)}
                    >
                      {item.judul}
                    </h6>

                    <div
                      className="text-muted d-flex flex-column gap-0.5 mb-1"
                      style={{ fontSize: "0.66rem" }}
                    >
                      <div className="d-flex align-items-center gap-1">
                        <Building2
                          size={10}
                          className="text-secondary flex-shrink-0"
                        />
                        <span className="text-dark fw-medium text-truncate">
                          {item.namaPerusahaan}
                        </span>
                      </div>
                      {item.dikerjakanOleh && (
                        <div className="d-flex align-items-center gap-1">
                          <UserIcon
                            size={10}
                            className="text-secondary flex-shrink-0"
                          />
                          <span className="text-truncate">
                            {item.dikerjakanOleh}
                          </span>
                        </div>
                      )}
                      <div className="d-flex align-items-center gap-1">
                        <Calendar
                          size={10}
                          className="text-secondary flex-shrink-0"
                        />
                        <span className="text-truncate">
                          {formatDateIndo(item.uploadedAt)}
                        </span>
                      </div>
                      {targetUrl && (
                        <div className="d-flex align-items-center gap-1 pt-0.5">
                          <Link2
                            size={10}
                            className="text-primary flex-shrink-0"
                          />
                          <a
                            href={targetUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary text-decoration-none text-truncate fw-medium"
                            title={targetUrl}
                          >
                            {targetUrl}
                          </a>
                        </div>
                      )}
                    </div>

                    {item.caption && (
                      <p
                        className="text-secondary mb-0 mt-auto pt-1 border-top"
                        style={{
                          display: "-webkit-box",
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: "vertical",
                          overflow: "hidden",
                          fontSize: "0.64rem",
                          lineHeight: 1.25,
                        }}
                      >
                        {item.caption}
                      </p>
                    )}

                    {item.revisionNote && (
                      <div
                        className="p-1 rounded bg-warning-subtle border border-warning-subtle mt-1"
                        style={{ cursor: "pointer" }}
                        onClick={() => openDetailView(item)}
                      >
                        <div
                          className="fw-semibold text-warning-emphasis d-flex align-items-center gap-1 mb-0.5"
                          style={{ fontSize: "0.6rem" }}
                        >
                          <MessageSquare size={9} />
                          <span className="text-truncate">
                            Revisi
                            {item.revisionBy ? ` (${item.revisionBy})` : ""}:
                          </span>
                        </div>
                        <div
                          className="text-dark"
                          style={{
                            display: "-webkit-box",
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: "vertical",
                            overflow: "hidden",
                            fontSize: "0.64rem",
                            lineHeight: 1.2,
                          }}
                        >
                          {item.revisionNote}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Card Footer */}
                  <div className="card-footer bg-light border-top py-1 px-1.5 d-flex align-items-center justify-content-between gap-1 flex-wrap">
                    <div className="d-flex align-items-center gap-1 flex-wrap">
                      <button
                        type="button"
                        className="btn btn-outline-secondary btn-sm py-0 px-1.5 d-inline-flex align-items-center gap-1"
                        style={{ fontSize: "0.63rem" }}
                        title="Tinjau Detail"
                        onClick={() => openDetailView(item)}
                      >
                        <Eye size={10} />
                        <span>Detail</span>
                      </button>

                      {!isAdmin && (
                        <button
                          type="button"
                          className="btn btn-outline-warning text-dark btn-sm py-0 px-1.5 d-inline-flex align-items-center gap-1 fw-medium"
                          style={{ fontSize: "0.63rem" }}
                          title={
                            item.revisionNote
                              ? "Edit Catatan Revisi"
                              : "Tambah Catatan Revisi"
                          }
                          onClick={() => openDetailView(item)}
                        >
                          <MessageSquare size={10} />
                          <span>{item.revisionNote ? "Edit" : "Revisi"}</span>
                        </button>
                      )}

                      {!isAdmin &&
                        !item.revisionNote &&
                        item.revisionStage === "awaiting_user_approval" && (
                          <button
                            type="button"
                            className="btn btn-success btn-sm py-0 px-1.5 d-inline-flex align-items-center gap-1 fw-semibold"
                            style={{ fontSize: "0.63rem" }}
                            title="Setujui Hasil Revisi"
                            onClick={() => handleApproveRevisionAction(item.id)}
                          >
                            <CheckCircle2 size={10} />
                            <span>Setujui</span>
                          </button>
                        )}

                      {isAdmin &&
                        !item.revisionNote &&
                        item.revisionStage ===
                          "user_approved_awaiting_upload" && (
                          <button
                            type="button"
                            className="btn btn-success btn-sm py-0 px-1.5 d-inline-flex align-items-center gap-1 fw-semibold"
                            style={{ fontSize: "0.63rem" }}
                            title="Konfirmasi Sudah Upload agar Proses Selesai"
                            onClick={() => handleConfirmUploadAction(item.id)}
                          >
                            <Upload size={10} />
                            <span>ACC Upload</span>
                          </button>
                        )}

                      {targetUrl && (
                        <a
                          href={targetUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-primary btn-sm py-0 px-1.5 d-inline-flex align-items-center gap-1 fw-semibold"
                          style={{ fontSize: "0.63rem" }}
                          title="Buka Tautan"
                        >
                          <ExternalLink size={10} />
                          <span>Link</span>
                        </a>
                      )}
                    </div>

                    {isAdmin && (
                      <div className="d-flex align-items-center gap-0.5">
                        {confirmDeleteId === item.id ? (
                          <>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm py-0.5 px-1.5 fw-semibold"
                              style={{ fontSize: "0.66rem" }}
                              onClick={() => {
                                onDeleteShowcase(item.id);
                                setConfirmDeleteId(null);
                              }}
                            >
                              Hapus
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline-secondary btn-sm py-0.5 px-1.5"
                              style={{ fontSize: "0.66rem" }}
                              onClick={() => setConfirmDeleteId(null)}
                            >
                              Batal
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              className="btn btn-outline-primary btn-sm p-1 border-0"
                              title="Edit Showcase"
                              onClick={() => openEditForm(item)}
                            >
                              <Edit size={12} />
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline-danger btn-sm p-1 border-0"
                              title="Hapus Showcase"
                              onClick={() => setConfirmDeleteId(item.id)}
                            >
                              <Trash2 size={12} />
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination Showcase (Maksimal 20 item per halaman) */}
      {filteredItems.length > 0 && (
        <div className="d-flex justify-content-end mt-3 pt-3 border-top">
          <nav aria-label="Pagination Showcase">
            <ul className="pagination pagination-sm mb-0 shadow-xs">
              <li className={`page-item ${safeSlide <= 1 ? "disabled" : ""}`}>
                <button
                  type="button"
                  className="page-link d-inline-flex align-items-center justify-content-center px-2"
                  style={{ minWidth: "32px", height: "32px" }}
                  aria-label="Halaman sebelumnya"
                  disabled={safeSlide <= 1}
                  onClick={() => handleChangeSlide(safeSlide - 1)}
                >
                  <ChevronLeft size={14} />
                </button>
              </li>

              {Array.from({ length: totalSlides }, (_, idx) => idx + 1)
                .filter(
                  (pageNum) =>
                    totalSlides <= 7 ||
                    pageNum === 1 ||
                    pageNum === totalSlides ||
                    Math.abs(pageNum - safeSlide) <= 1,
                )
                .map((pageNum, idx, arr) => {
                  const prevNum = idx > 0 ? arr[idx - 1] : null;
                  return (
                    <React.Fragment key={pageNum}>
                      {prevNum !== null && pageNum - prevNum > 1 && (
                        <li className="page-item disabled">
                          <span
                            className="page-link d-inline-flex align-items-center justify-content-center px-2"
                            style={{ minWidth: "32px", height: "32px" }}
                          >
                            ...
                          </span>
                        </li>
                      )}
                      <li
                        className={`page-item ${safeSlide === pageNum ? "active" : ""}`}
                      >
                        <button
                          type="button"
                          className="page-link d-inline-flex align-items-center justify-content-center px-2 fw-semibold"
                          style={{ minWidth: "32px", height: "32px" }}
                          onClick={() => handleChangeSlide(pageNum)}
                        >
                          {pageNum}
                        </button>
                      </li>
                    </React.Fragment>
                  );
                })}

              <li
                className={`page-item ${safeSlide >= totalSlides ? "disabled" : ""}`}
              >
                <button
                  type="button"
                  className="page-link d-inline-flex align-items-center justify-content-center px-2"
                  style={{ minWidth: "32px", height: "32px" }}
                  aria-label="Halaman berikutnya"
                  disabled={safeSlide >= totalSlides}
                  onClick={() => handleChangeSlide(safeSlide + 1)}
                >
                  <ChevronRight size={14} />
                </button>
              </li>
            </ul>
          </nav>
        </div>
      )}
    </div>
  );
};