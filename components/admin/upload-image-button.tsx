"use client";

import { useToast } from "@/hooks/use-toast";
import { UploadButton } from "@/lib/uploadthing";
import { useRouter } from "next/navigation";

const UploadImageButton = () => {
  const { toast } = useToast();
  const router = useRouter();

  return (
    <div className="absolute top-2 right-2 flex items-center gap-1">
      <p>Upload images to the gallery</p>
      <UploadButton
        endpoint="imageUploader"
        appearance={{
          button: {
            border: "1px solid gray",
            color: "gray",
            padding: "1em",
          },
          container: {},
          allowedContent: {},
        }}
        onClientUploadComplete={(res) => {
          const failed = res.filter((r) => !r.serverData?.ok);
          const saved = res.length - failed.length;

          if (failed.length) {
            toast({
              variant: "destructive",
              description:
                saved > 0
                  ? `${saved} uploaded, ${failed.length} failed. Please try the failed ones again.`
                  : "Upload failed. Please try again.",
            });
          } else {
            toast({
              description: `Uploaded ${saved} image${saved === 1 ? "" : "s"}.`,
            });
          }
          router.refresh();
        }}
        onUploadError={(error: Error) => {
          toast({
            variant: "destructive",
            description: `ERROR! ${error.message}`,
          });
        }}
      />
    </div>
  );
};

export default UploadImageButton;
