import { createUploadthing, type FileRouter } from "uploadthing/next";
import { UploadThingError, UTApi } from "uploadthing/server";
import { auth } from "@/auth";
import { requireAdminAction } from "@/lib/auth-guard";
import { saveUploadedImage } from "@/lib/data/images";

const f = createUploadthing();
const utapi = new UTApi();

export const ourFileRouter = {
  imageUploader: f({ image: { maxFileSize: "4MB", maxFileCount: 10 } })
    .middleware(async () => {
      const session = await auth();
      if (!session || !(await requireAdminAction()))
        throw new UploadThingError("Unauthorized");
      return { userId: session.user.id };
    })
    .onUploadComplete(async ({ metadata, file }) => {
      try {
        await saveUploadedImage({
          url: file.ufsUrl,
          key: file.key,
          fileName: file.name,
        });
        return { ok: true as const, uploadedBy: metadata.userId };
      } catch (err) {
        console.error("Saving image failed; removing uploaded file:", err);
        try {
          await utapi.deleteFiles(file.key);
        } catch (deleteErr) {
          console.error(
            `Could not remove orphaned upload ${file.key}:`,
            deleteErr,
          );
        }
        return {
          ok: false as const,
          error: "Upload failed. Please try again.",
        };
      }
    }),
} satisfies FileRouter;

export type OurFileRouter = typeof ourFileRouter;
