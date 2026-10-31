import fs from "fs";
import path from "path";
import Handlebars from "handlebars";

const TEMPLATES_DIR = path.join(process.cwd(), "templates", "emails");

export const SCOREUP_LOGO_URL =
  "https://res.cloudinary.com/gkgw0y49/image/upload/c_scale,w_280,f_png,q_auto/v1791770466/logo-new.png";

// In-memory cache for compiled Handlebars templates
const templateCache = new Map<string, Handlebars.TemplateDelegate>();

/**
 * Đọc và biên dịch template Handlebars từ thư mục templates/emails/
 */
function getCompiledTemplate(templateRelativePath: string): Handlebars.TemplateDelegate {
  const cached = templateCache.get(templateRelativePath);
  if (cached) return cached;

  const fullPath = path.join(TEMPLATES_DIR, `${templateRelativePath}.hbs`);
  if (!fs.existsSync(fullPath)) {
    throw new Error(`Email template not found: ${fullPath}`);
  }

  const source = fs.readFileSync(fullPath, "utf-8");
  const compiled = Handlebars.compile(source);
  templateCache.set(templateRelativePath, compiled);
  return compiled;
}

export interface EmailTemplateContext {
  title: string;
  displayName?: string;
  otp?: string;
  logoUrl?: string;
  currentYear?: number;
  [key: string]: unknown;
}

/**
 * Render email hoàn chỉnh kết hợp layout base và template con
 */
export function renderEmailTemplate(
  templateName: string,
  context: EmailTemplateContext
): string {
  const baseLayout = getCompiledTemplate("layouts/base");
  const bodyTemplate = getCompiledTemplate(templateName);

  const mergedContext = {
    ...context,
    logoUrl: context.logoUrl || SCOREUP_LOGO_URL,
    currentYear: context.currentYear || new Date().getFullYear()
  };

  const bodyHtml = bodyTemplate(mergedContext);

  return baseLayout({
    ...mergedContext,
    body: bodyHtml
  });
}
