"use client";
import { jsonApiService } from "@/services/jsonApiService";
import { PATHNAME } from "@/utils/constants";
import loginValidationSchema, { Tlogin } from "@/validationSchema/login";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import React from "react";
import { Controller, FormProvider, useForm } from "react-hook-form";

const page = () => {
  const router = useRouter();
  const loginFormMethod = useForm<Tlogin>({
    defaultValues: {
      email: "manik.jain02@gmail.com",
      password: "ManikJain",
    },
    resolver: zodResolver(loginValidationSchema),
  });
  const { control, handleSubmit } = loginFormMethod;

  const { mutate, isPending } = useMutation({
    mutationFn: async (data: Tlogin) => {
      return await jsonApiService.createResource({
        resource: "/users/login",
        data,
      });
    },
    onSuccess: (variables) => {
      jsonApiService.setUserToken(variables.user.token);
      document.cookie = `token=${variables.user.token}; max-age=${60 * 60 * 24 * 7}; path=/; SameSite=Lax`;
      router.replace(PATHNAME.dashboard.index);
    },
    onError: (error) => {},
  });

  const handleLogin = handleSubmit(async (data) => mutate(data));

  return (
    <div className="p-2">
      <div className="flex flex-col gap-4">
        <FormProvider {...loginFormMethod}>
          <Controller
            name="email"
            control={control}
            render={({ field: { value, onChange } }) => {
              return (
                <div className="flex flex-row gap-1">
                  <p className="text-black">Email</p>
                  <input
                    value={value}
                    onChange={onChange}
                    className="border text-black"
                  />
                </div>
              );
            }}
          />
          <Controller
            name="password"
            control={control}
            render={({ field: { value, onChange } }) => {
              return (
                <div className="flex flex-row gap-1">
                  <p className="text-black">Password</p>
                  <input
                    value={value}
                    onChange={onChange}
                    className="border text-black"
                  />
                </div>
              );
            }}
          />
        </FormProvider>
      </div>
      <button
        className="border bg-green-600 px-2"
        onClick={handleLogin}
        disabled={isPending}
      >
        Login
      </button>
    </div>
  );
};

export default page;
