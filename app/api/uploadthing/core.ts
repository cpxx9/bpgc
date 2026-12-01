import { createUploadthing, type FileRouter } from "uploadthing/next";
import { UploadThingError } from "uploadthing/server";
import { auth } from "@/auth";
import { requireAdminAction } from "@/lib/auth-guard";
import { formatError } from "@/lib/utils";
import { saveUploadedImage } from "@/lib/data/images";

const f = createUploadthing();

export const ourFileRouter = {
  imageUploader: f({
    image: {
      maxFileSize: "4MB",
      maxFileCount: 10,
    },
  })
    .middleware(async () => {
      const session = await auth();
      const isAdmin = await requireAdminAction();
      if (!session || !isAdmin) throw new UploadThingError("Unauthorized");
      return { userId: session?.user?.id };
    })
    .onUploadComplete(async ({ metadata, file }) => {
      try {
        await saveUploadedImage({
          url: file.ufsUrl,
          key: file.key,
          fileName: file.name,
        });
        return { uploadedBy: metadata.userId };
      } catch (err) {
        console.error("saveUploadedImage failed:", err);
        throw new UploadThingError(
          "Image uploaded but not saved to the database.",
        );
      }
    }),
} satisfies FileRouter;
export type OurFileRouter = typeof ourFileRouter;
