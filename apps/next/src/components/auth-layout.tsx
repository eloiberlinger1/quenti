import { zodResolver } from "@hookform/resolvers/zod";
import { signIn, useSession } from "next-auth/react";
import { useRouter } from "next/router";
import React from "react";
import { Controller, type SubmitHandler, useForm } from "react-hook-form";
import { z } from "zod";

import { HeadSeo } from "@quenti/components/head-seo";

import {
  Box,
  Button,
  Center,
  Container,
  Fade,
  Flex,
  FormControl,
  FormErrorMessage,
  FormLabel,
  Heading,
  Input,
  Stack,
  VStack,
  useColorModeValue,
} from "@chakra-ui/react";

import { Logo } from "../../../../packages/components/logo";
import { LazyWrapper } from "../common/lazy-wrapper";
import { useTelemetry } from "../lib/telemetry";
import { getSafeRedirectUrl } from "../lib/urls";
import { Loading } from "./loading";

export interface AuthLayoutProps {
  onUserExists: (callbackUrl: string) => void;
}

interface LoginFormInputs {
  username: string;
  password: string;
}

const schema = z.object({
  username: z.string().trim().min(1, "Enter your username"),
  password: z.string().min(1, "Enter your password"),
});

export const AuthLayout: React.FC<AuthLayoutProps> = ({ onUserExists }) => {
  const router = useRouter();
  const { event } = useTelemetry();
  const { status, data: session } = useSession();
  const callbackUrl =
    typeof router.query.callbackUrl == "string"
      ? router.query.callbackUrl
      : "/home";
  const safeCallbackUrl = getSafeRedirectUrl(callbackUrl);

  React.useEffect(() => {
    if (session?.user) onUserExists(safeCallbackUrl);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.user]);

  const loading = status == "loading" || session?.user;

  const {
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormInputs>({
    resolver: zodResolver(schema),
    defaultValues: {
      username: "",
      password: "",
    },
  });

  const calculateMargin = () => {
    const vh = window.innerHeight;
    const margin = vh / 2 - 200;
    return margin;
  };

  React.useEffect(() => {
    if (typeof window == "undefined") return;
    setMargin(calculateMargin());

    const handleResize = () => {
      setMargin(calculateMargin());
    };

    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  const [margin, setMargin] = React.useState(0);

  const onSubmit: SubmitHandler<LoginFormInputs> = async (data) => {
    // On success, this refreshes the session, which triggers onUserExists
    const result = await signIn("credentials", { ...data, redirect: false });
    if (result?.ok) {
      await event("login", {});
      return;
    }

    setError("password", {
      message:
        result?.error == "CredentialsSignin"
          ? "Incorrect username or password"
          : "Something went wrong, please try again",
    });
  };

  const gradient = useColorModeValue(
    "linear(to-t, gray.50, blue.300)",
    "linear(to-t, gray.1000, blue.300)",
  );
  const gradientOpacity = useColorModeValue("0.3", "0.1");

  return (
    <>
      <HeadSeo title="Log in" />
      <LazyWrapper>
        <Center h="100vh" w="full" position="relative">
          <Fade
            in
            transition={{
              enter: {
                duration: 1.5,
                delay: 0.2,
                ease: "easeOut",
              },
            }}
          >
            <Box
              position="absolute"
              top="0"
              left="0"
              w="full"
              h="50vh"
              opacity={gradientOpacity}
              bgGradient={gradient}
            />
          </Fade>
          {!loading ? (
            <Flex h="100vh" w="full" position="relative" pt={`${margin}px`}>
              <Container w="sm" zIndex={10}>
                <Fade
                  in
                  initial={{
                    opacity: -1,
                    transform: "translateY(-16px)",
                  }}
                  animate={{
                    opacity: 1,
                    transform: "translateY(0)",
                    transition: {
                      delay: 0.1,
                      duration: 0.3,
                      ease: "easeOut",
                    },
                  }}
                >
                  <VStack spacing="8">
                    <Logo width={24} height={24} />
                    <Heading fontSize="24px" textAlign="center">
                      Welcome back
                    </Heading>
                    <form
                      style={{
                        width: "100%",
                      }}
                      onSubmit={handleSubmit(onSubmit)}
                    >
                      <Stack spacing="4" w="full">
                        <Controller
                          name="username"
                          control={control}
                          render={({ field }) => (
                            <FormControl isInvalid={!!errors.username}>
                              <FormLabel fontSize="sm">Username</FormLabel>
                              <Input
                                {...field}
                                autoComplete="username"
                                autoCapitalize="none"
                                autoCorrect="off"
                                autoFocus
                                minH="44px"
                                borderColor="gray.300"
                                _dark={{
                                  borderColor: "gray.600",
                                }}
                              />
                              <FormErrorMessage>
                                {errors.username?.message}
                              </FormErrorMessage>
                            </FormControl>
                          )}
                        />
                        <Controller
                          name="password"
                          control={control}
                          render={({ field }) => (
                            <FormControl isInvalid={!!errors.password}>
                              <FormLabel fontSize="sm">Password</FormLabel>
                              <Input
                                {...field}
                                type="password"
                                autoComplete="current-password"
                                minH="44px"
                                borderColor="gray.300"
                                _dark={{
                                  borderColor: "gray.600",
                                }}
                              />
                              <FormErrorMessage>
                                {errors.password?.message}
                              </FormErrorMessage>
                            </FormControl>
                          )}
                        />
                        <Button
                          type="submit"
                          mt="2"
                          size="lg"
                          fontSize="sm"
                          shadow="0 4px 6px -1px rgba(0, 0, 0, 0.04),0 2px 4px -1px rgba(0, 0, 0, 0.01)"
                          isLoading={isSubmitting}
                        >
                          Log in
                        </Button>
                      </Stack>
                    </form>
                  </VStack>
                </Fade>
              </Container>
            </Flex>
          ) : (
            <Loading />
          )}
        </Center>
      </LazyWrapper>
    </>
  );
};
