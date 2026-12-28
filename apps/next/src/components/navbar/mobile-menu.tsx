import { useSession } from "next-auth/react";
import NextLink from "next/link";
import { useRouter } from "next/router";
import React from "react";

import { Link } from "@quenti/components";
import { WEBSITE_URL } from "@quenti/lib/constants/url";

import {
  Box,
  Button,
  Menu,
  MenuButton,
  MenuDivider,
  MenuList,
  Stack,
  useColorModeValue,
} from "@chakra-ui/react";

import {
  IconBooks,
  IconChevronDown,
  IconCloudDownload,
  IconFolder,
  IconSchool,
} from "@tabler/icons-react";

import { MenuOption } from "../menu-option";
import { TeacherOnly } from "../teacher-only";
import { MobileUserOptions } from "./mobile-user-options";

export interface MobileMenuProps {
  isOpen: boolean;
  onClose: () => void;
  onFolderClick: () => void;
  onClassClick: () => void;
  onImportClick: () => void;
}

export const MobileMenu: React.FC<MobileMenuProps> = ({
  isOpen,
  onClose,
  onFolderClick,
  onClassClick,
  onImportClick,
}) => {
  const router = useRouter();
  React.useEffect(() => {
    // Also fires when navigating to the page that is already open
    router.events.on("routeChangeComplete", onClose);
    return () => router.events.off("routeChangeComplete", onClose);
  }, [router.events, onClose]);

  const { data: session, status } = useSession()!;
  const menuBg = useColorModeValue("white", "gray.800");

  React.useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = "";
      };
    }
  }, [isOpen]);

  const [menuOpen, setMenuOpen] = React.useState(false);

  return (
    <>
      <Box
        position="absolute"
        top="80px"
        left="0"
        w="full"
        h="calc(var(--app-height) - var(--navbar-height))"
        pointerEvents={isOpen ? "auto" : "none"}
        className="backdrop-blur-sm"
        bg="rgba(247, 250, 252, 0.75)"
        _dark={{
          bg: "rgba(23, 25, 35, 0.75)",
        }}
        opacity={isOpen ? 1 : 0}
        transition="opacity ease-in-out 200ms"
        onClick={() => {
          onClose();
        }}
      />
      <Stack
        pos="absolute"
        insetX={0}
        maxH="calc(var(--app-height) - var(--navbar-height))"
        overflowY="auto"
        overscrollBehavior="contain"
        opacity={isOpen ? 1 : 0}
        visibility={isOpen ? "visible" : "hidden"}
        transition="opacity ease-in-out 200ms, visibility 200ms"
        pointerEvents={isOpen ? "auto" : "none"}
        className="backdrop-blur-2xl"
        px="6"
        pt="10"
        pb="calc(var(--safe-bottom) + 24px)"
        spacing={8}
      >
        <Stack spacing={4}>
          {session?.user && (
            <Button
              h="44px"
              variant="outline"
              colorScheme="gray"
              fontWeight={700}
              fontSize="sm"
              onClick={async () => {
                onClose();
                await router.push("/home");
              }}
            >
              Home
            </Button>
          )}
          {session?.user && (
            <Menu
              boundary="scrollParent"
              placement="bottom"
              isOpen={menuOpen}
              onOpen={() => setMenuOpen(true)}
              onClose={() => setMenuOpen(false)}
            >
              <MenuButton>
                <Button
                  w="full"
                  h="44px"
                  fontWeight={700}
                  fontSize="sm"
                  rightIcon={
                    <IconChevronDown
                      style={{
                        transition: "rotate ease-in-out 200ms",
                        rotate: menuOpen ? "180deg" : "0deg",
                      }}
                    />
                  }
                  as="div"
                >
                  Create
                </Button>
              </MenuButton>
              <MenuList
                bg={menuBg}
                py={0}
                overflow="hidden"
                w="calc(100vw - 48px - var(--safe-left) - var(--safe-right))"
              >
                <NextLink href="/create" passHref>
                  <MenuOption
                    icon={<IconBooks size={20} />}
                    label="Study set"
                    onClick={() => {
                      onClose();
                    }}
                  />
                </NextLink>
                <MenuOption
                  icon={<IconCloudDownload size={20} />}
                  label="Import from Quizlet"
                  onClick={() => {
                    onClose();
                    onImportClick();
                  }}
                />
                <MenuDivider />
                <MenuOption
                  icon={<IconFolder size={20} />}
                  label="Folder"
                  onClick={() => {
                    onClose();
                    onFolderClick();
                  }}
                />
                <TeacherOnly>
                  <MenuOption
                    icon={<IconSchool size={20} />}
                    label="Class"
                    onClick={() => {
                      onClose();
                      onClassClick();
                    }}
                  />
                </TeacherOnly>
              </MenuList>
            </Menu>
          )}
          {status !== "loading" && !session && (
            <>
              <Button
                h="44px"
                variant="ghost"
                colorScheme="gray"
                as={Link}
                href={`${WEBSITE_URL}/features`}
              >
                Features
              </Button>
              <Button
                h="44px"
                variant="ghost"
                colorScheme="gray"
                as={Link}
                href={`${WEBSITE_URL}/features`}
              >
                Solutions
              </Button>
              <Button
                h="44px"
                variant="ghost"
                colorScheme="gray"
                as={Link}
                href={`${WEBSITE_URL}/pricing`}
              >
                Pricing
              </Button>
              <Button
                mt="4"
                h="44px"
                colorScheme="gray"
                variant="outline"
                as={Link}
                href="/auth/login"
              >
                Log in
              </Button>
            </>
          )}
        </Stack>
        {session?.user && <MobileUserOptions closeMenu={onClose} />}
      </Stack>
    </>
  );
};

export default MobileMenu;
