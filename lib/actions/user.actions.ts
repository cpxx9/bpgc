"use server";

import { idSchema, signInFormSchema, signUpFormSchema, updateUserSchema } from "@/lib/validators";
import { auth, signIn, signOut } from "@/auth";
import { isRedirectError } from "next/dist/client/components/redirect-error";
import { hashSync } from "bcrypt-ts-edge";
import { prisma } from "@/db/prisma";
import { formatError } from "@/lib/utils";
import type {
  FilterResolvers,
  SafeUser,
  UpdateUser,
  User,
  UserSearchParams,
} from "@/types";
import { revalidatePath } from "next/cache";
import { PAGE_SIZE } from "@/lib/constants";
import { requireAdminAction } from "@/lib/auth-guard";
import { Prisma } from "@prisma/client";
import { buildFilterWhere, paginate } from "@/lib/paginate";
import { isLoginBlocked } from "@/lib/rate-limit-login";
import { getClientIp } from "@/lib/rate-limit";
import { headers } from "next/headers";

const USER_FILTERS: FilterResolvers<Prisma.UserWhereInput> = {
  role: (v) => (v === "admin" || v === "user" ? { role: v } : null),
};

export async function signInWithCredentials(
  previousState: unknown,
  formData: FormData,
) {
  try {
    const user = signInFormSchema.parse({
      email: formData.get("email"),
      password: formData.get("password"),
    });

    if (await isLoginBlocked(getClientIp(await headers()), user.email)) {
      return {
        success: false,
        message: "Too many sign-in attempts. Try again in 15 minutes.",
      };
    }

    await signIn("credentials", { ...user, redirect: false });
    return { success: true, message: "Sign in success." };
  } catch (error) {
    if (isRedirectError(error)) {
      throw error;
    }

    return { success: false, message: "Invalid credentials" };
  }
}

export async function signOutUser() {
  await signOut({ redirectTo: "/" });
}

export async function createUser(prevState: unknown, formData: FormData) {
  try {
    const admin = await requireAdminAction();
    if (!admin) throw new Error("You are not authorized!");
    const user = signUpFormSchema.parse({
      name: formData.get("name"),
      email: formData.get("email"),
      password: formData.get("password"),
      confirmPassword: formData.get("confirmPassword"),
    });

    user.password = hashSync(user.password, 10);
    await prisma.user.create({
      data: {
        name: user.name,
        email: user.email,
        password: user.password,
      },
    });

    revalidatePath("/admin/users");

    return { success: true, message: "User registered successfully." };
  } catch (error) {
    if (isRedirectError(error)) {
      throw error;
    }

    return { success: false, message: formatError(error) };
  }
}

export async function getUserCount() {
  try {
    const admin = await requireAdminAction();
    if (!admin) throw new Error("You are not authorized!");
    const userCount = await prisma.user.count();

    return { success: true, userCount };
  } catch (error) {
    return { success: false, message: formatError(error) };
  }
}

export async function getUserById(userId: string | undefined) {
  if (!(await requireAdminAction())) throw new Error("You are not authorized!");
  if (!userId) throw new Error("No id passed");
  const user = await prisma.user.findFirst({
    where: { id: userId },
    select: { id: true, name: true, email: true, role: true },
  });
  if (!user) throw new Error("User not found");
  return { ...user, role: user.role === "admin" ? ("admin" as const) : ("user" as const) };
}

export async function getAllUsers({
  limit = PAGE_SIZE,
  page,
  query,
  filters,
}: {
  limit?: number;
  page: number;
  query?: string;
  filters?: UserSearchParams;
}) {
  const admin = await requireAdminAction();
  if (!admin) throw new Error("You are not authorized!");
  return paginate<SafeUser, Prisma.UserWhereInput>({
    page,
    limit,
    query,
    searchFields: ["name", "email"],
    baseWhere: buildFilterWhere(USER_FILTERS, filters),
    findMany: ({ where, take, skip }) =>
      prisma.user.findMany({
        where,
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          createdAt: true,
          updatedAt: true,
        },
        take,
        skip,
        orderBy: { createdAt: "desc" },
      }),
    count: ({ where }) => prisma.user.count({ where }),
  });
}

export async function deleteUser(rawId: string) {
  try {
    const admin = await requireAdminAction();
    if (!admin) throw new Error("You are not authorized!");
    const id = idSchema.parse(rawId);
    await prisma.user.delete({ where: { id } });
    revalidatePath("/admin/users");
    return {
      success: true,
      message: "User deleted successfully",
    };
  } catch (err) {
    return {
      success: false,
      message: formatError(err),
    };
  }
}

export async function updateUser(input: UpdateUser) {
  try {
    const admin = await requireAdminAction();
    if (!admin) throw new Error("You are not authorized!");
    const user = updateUserSchema.parse(input);
    await prisma.user.update({
      where: { id: user.id },
      data: {
        name: user.name,
        role: user.role,
      },
    });

    revalidatePath("/admin/users");

    return {
      success: true,
      message: "User updated successfully",
    };
  } catch (err) {
    return {
      success: false,
      message: formatError(err),
    };
  }
}
