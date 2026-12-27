import { Center, Spinner } from "@chakra-ui/react";

interface LoadingProps {
  fullHeight?: boolean;
}

export const Loading: React.FC<LoadingProps> = ({ fullHeight = false }) => {
  return (
    <Center
      height={
        !fullHeight ? "calc(var(--app-height) - 160px)" : "var(--app-height)"
      }
    >
      <Spinner color="blue.200" />
    </Center>
  );
};
