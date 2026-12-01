import "server-only";
import { prisma } from "@/db/prisma";
import { revalidatePath } from "next/cache";
import { revalidatePublic } from "@/lib/revalidate-public";

export async function saveUploadedImage(data: {
  url: string;
  key: string;
  fileName: string;
}) {
  await prisma.images.create({ data });
  revalidatePath("/admin/gallery");
  revalidatePublic("images");
}
