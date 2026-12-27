import { Box, type BoxProps, Container } from "@chakra-ui/react";

/** Space to leave below content that the bar could otherwise cover */
export const BOTTOM_BAR_SPACE = "calc(104px + env(safe-area-inset-bottom))";

/** Holds the main action at the bottom of the screen, within thumb's reach */
export const BottomBar: React.FC<BoxProps> = ({ children, ...props }) => (
  <Box
    w="full"
    bg="white"
    borderTopWidth="2px"
    borderTopColor="gray.100"
    _dark={{
      bg: "gray.800",
      borderTopColor: "gray.750",
    }}
    pb="env(safe-area-inset-bottom)"
    {...props}
  >
    <Container maxW="4xl" py={{ base: 3, md: 4 }}>
      {children}
    </Container>
  </Box>
);
