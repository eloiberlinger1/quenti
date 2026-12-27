import React from "react";

import { statusBarColors } from "@quenti/lib/chakra-theme";

import { useColorMode } from "@chakra-ui/react";

/**
 * The theme is chosen in the app and not by the system, so the colour can't be
 * set with a prefers-color-scheme media query.
 */
export const StatusBarColor = () => {
  const { colorMode } = useColorMode();

  React.useEffect(() => {
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", statusBarColors[colorMode]);
  }, [colorMode]);

  return null;
};
