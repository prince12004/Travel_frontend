"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { changePasswordSchema, profileSchema } from "@travel/validations";
import { BadgeCheck, Camera, Loader2, ShieldAlert } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRef, useState, type ChangeEvent } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { AccountHeading, Panel } from "@/components/account/account-shell";
import { useExperience } from "@/components/layout/experience-provider";
import { Button } from "@/components/ui/button";
import { TextInput } from "@/components/ui/form-fields";
import { api, errorMessage } from "@/lib/api";
import { useSession } from "@/lib/session";

const MAX_UPLOAD = 5 * 1024 * 1024;

/** Downscales a photo to a square JPEG for upload. */
async function square(file: File, size: number) {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const scale = Math.max(size / bitmap.width, size / bitmap.height);
  canvas.getContext("2d")!.drawImage(bitmap, (size - bitmap.width * scale) / 2, (size - bitmap.height * scale) / 2, bitmap.width * scale, bitmap.height * scale);
  return canvas;
}
const toUpload = async (file: File) => new Promise<Blob>((resolve, reject) => void square(file, 384).then((canvas) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Couldn't read that image."))), "image/jpeg", 0.88), reject));

export default function ProfilePage() {
  const { notify } = useExperience();
  const user = useSession((state) => state.session!.user);
  const updateUser = useSession((state) => state.updateUser);
  const avatar = user.avatarUrl ?? null;
  const [photoBusy, setPhotoBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [failure, setFailure] = useState("");
  const [passwordFailure, setPasswordFailure] = useState("");

  const profile = useForm<z.infer<typeof profileSchema>>({ resolver: zodResolver(profileSchema), values: { name: user.name, email: user.email, mobile: user.mobile } });
  const password = useForm<z.infer<typeof changePasswordSchema>>({ resolver: zodResolver(changePasswordSchema) });

  const saveProfile = profile.handleSubmit(async (values) => {
    setFailure("");
    try {
      updateUser(await api.auth.updateProfile(values));
      notify("Profile updated");
    } catch (error) {
      setFailure(errorMessage(error));
    }
  });

  const savePassword = password.handleSubmit(async ({ currentPassword, password: next }) => {
    setPasswordFailure("");
    try {
      await api.auth.changePassword(currentPassword, next);
      password.reset({ currentPassword: "", password: "", confirmPassword: "" });
      notify("Password changed");
    } catch (error) {
      setPasswordFailure(errorMessage(error));
    }
  });

  const pickPhoto = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return notify("Choose a JPG, PNG or WebP image.");
    if (file.size > MAX_UPLOAD) return notify("Choose an image under 5 MB.");
    setPhotoBusy(true);
    try {
      const { avatarUrl } = await api.account.uploadAvatar(await toUpload(file));
      updateUser({ ...user, avatarUrl });
      notify("Photo updated");
    } catch (error) {
      notify(errorMessage(error));
    } finally {
      setPhotoBusy(false);
    }
  };

  const removePhoto = async () => {
    try {
      await api.account.removeAvatar();
      updateUser({ ...user, avatarUrl: undefined });
    } catch (error) {
      notify(errorMessage(error));
    }
  };

  const verification = [
    { channel: "email", label: "Email", value: user.email, verified: user.emailVerified },
    { channel: "mobile", label: "Mobile", value: user.mobile, verified: user.mobileVerified },
  ];

  return (
    <>
      <AccountHeading title="Profile" description="Your details are used for bookings and travel documents." />
      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <Panel>
            <h2 className="text-lg font-bold">Personal information</h2>
            <form onSubmit={saveProfile} noValidate className="mt-4 space-y-4">
              {failure && <p role="alert" className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">{failure}</p>}
              <TextInput label="Full name" autoComplete="name" error={profile.formState.errors.name?.message} {...profile.register("name")} />
              <div className="grid gap-4 sm:grid-cols-2">
                <TextInput label="Email" type="email" autoComplete="email" hint="Changing it needs re-verification" error={profile.formState.errors.email?.message} {...profile.register("email")} />
                <TextInput label="Mobile number" type="tel" autoComplete="tel" hint="Changing it needs re-verification" error={profile.formState.errors.mobile?.message} {...profile.register("mobile")} />
              </div>
              <Button type="submit" disabled={profile.formState.isSubmitting}>{profile.formState.isSubmitting && <Loader2 className="animate-spin" />}Save changes</Button>
            </form>
          </Panel>
          <Panel>
            <h2 className="text-lg font-bold">Change password</h2>
            <form onSubmit={savePassword} noValidate className="mt-4 space-y-4">
              {passwordFailure && <p role="alert" className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">{passwordFailure}</p>}
              <TextInput label="Current password" type="password" autoComplete="current-password" error={password.formState.errors.currentPassword?.message} {...password.register("currentPassword")} />
              <div className="grid gap-4 sm:grid-cols-2">
                <TextInput label="New password" type="password" autoComplete="new-password" error={password.formState.errors.password?.message} {...password.register("password")} />
                <TextInput label="Confirm new password" type="password" autoComplete="new-password" error={password.formState.errors.confirmPassword?.message} {...password.register("confirmPassword")} />
              </div>
              <Button type="submit" variant="outline" disabled={password.formState.isSubmitting}>Update password</Button>
            </form>
          </Panel>
        </div>
        <div className="space-y-6">
          <Panel className="text-center">
            <div className="relative mx-auto size-28 overflow-hidden rounded-full bg-brand-soft">
              {avatar ? <Image src={avatar} alt="Your profile photo" fill sizes="112px" className="object-cover" unoptimized /> : <span className="grid size-full place-items-center font-display text-4xl font-semibold text-brand">{user.name[0]}</span>}
            </div>
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={pickPhoto} aria-label="Upload profile photo" />
            <div className="mt-4 flex justify-center gap-2">
              <Button variant="outline" size="sm" disabled={photoBusy} onClick={() => fileRef.current?.click()}>{photoBusy ? <Loader2 className="animate-spin" /> : <Camera />} {avatar ? "Change photo" : "Add photo"}</Button>
              {avatar && <Button variant="ghost" size="sm" disabled={photoBusy} onClick={removePhoto}>Remove</Button>}
            </div>
            <p className="mt-2 text-xs text-ink-muted">JPG, PNG or WebP, up to 5 MB</p>
          </Panel>
          <Panel>
            <h2 className="text-lg font-bold">Verification</h2>
            <ul className="mt-3 space-y-3">
              {verification.map((item) => (
                <li key={item.channel} className="flex items-center justify-between gap-3">
                  <span className="min-w-0"><span className="block text-xs text-ink-muted">{item.label}</span><span className="block truncate text-sm font-semibold">{item.value}</span></span>
                  {item.verified ? <span className="flex items-center gap-1 text-xs font-semibold text-brand"><BadgeCheck className="size-4" aria-hidden />Verified</span> : <Link href={`/verify-otp?channel=${item.channel}&next=/my-account/profile`} className="flex items-center gap-1 text-xs font-semibold text-accent-ink hover:underline"><ShieldAlert className="size-4" aria-hidden />Verify</Link>}
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>
    </>
  );
}
