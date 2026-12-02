import html2canvas from "html2canvas";
import { ENGAGEMENT_IMAGE_SIZE } from "@/lib/engagementDesign";

/** Draw the card at full size and return it as a PNG file. */
export const renderEngagementImage = async (element: HTMLElement, fileName: string): Promise<File> => {
  if (document.fonts?.ready) await document.fonts.ready;
  const canvas = await html2canvas(element, {
    width: ENGAGEMENT_IMAGE_SIZE.width,
    height: ENGAGEMENT_IMAGE_SIZE.height,
    scale: 1,
    useCORS: true,
    logging: false,
    backgroundColor: null,
  });
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("Could not create the image");
  return new File([blob], fileName, { type: "image/png" });
};

/** On phones, open the share sheet (so it can go straight to WhatsApp); elsewhere, download the file. */
export const shareOrDownload = async (file: File) => {
  const nav = navigator as Navigator & { canShare?: (data: { files: File[] }) => boolean };
  const isTouch = window.matchMedia?.("(pointer: coarse)").matches;
  if (isTouch && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], title: "Engagement invitation" });
      return;
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return; // the person closed the share sheet
    }
  }
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
