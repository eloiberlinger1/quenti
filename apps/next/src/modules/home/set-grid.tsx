import { useSession } from "next-auth/react";

import { Link } from "@quenti/components";
import { api } from "@quenti/trpc";

import {
  Button,
  ButtonGroup,
  Flex,
  Grid,
  GridItem,
  Heading,
  Skeleton,
  Stack,
} from "@chakra-ui/react";

import { IconBrain, IconKeyframes, IconPlus } from "@tabler/icons-react";

import { FolderCard } from "../../components/folder-card";
import { GenericCard } from "../../components/generic-card";
import { StudySetCard } from "../../components/study-set-card";

export const SetGrid = () => {
  const { status } = useSession();
  const { data, isLoading: recentLoading } = api.recent.get.useQuery();
  const isLoading = status == "unauthenticated" || recentLoading;

  if (data && !data.entities.length) return null;

  return (
    <Stack spacing={6}>
      <Flex
        justifyContent="space-between"
        alignItems="center"
        wrap="wrap"
        gap="4"
      >
        <Skeleton isLoaded={!!data} rounded="md" fitContent>
          <Heading size="lg">Recent</Heading>
        </Skeleton>
        <ButtonGroup spacing="2">
          <Button
            as={Link}
            href="/create"
            h="44px"
            px="3"
            variant="outline"
            colorScheme="gray"
            leftIcon={<IconPlus size={18} />}
          >
            New set
          </Button>
          <Button
            as={Link}
            href="/create?import=true"
            h="44px"
            px="3"
            variant="outline"
            colorScheme="gray"
            leftIcon={<IconKeyframes size={18} />}
          >
            Paste a list
          </Button>
        </ButtonGroup>
      </Flex>
      <Grid templateColumns="repeat(auto-fill, minmax(256px, 1fr))" gap={4}>
        {isLoading &&
          Array.from({ length: 16 }).map((_, i) => (
            <GridItem h="156px" key={i}>
              <GenericCard.Skeleton />
            </GridItem>
          ))}
        {(data?.entities || []).map((item) => (
          <GridItem key={item.id} h="156px" position="relative">
            {item.entityType == "set" ? (
              <StudySetCard
                studySet={{
                  ...item,
                  visibility: item.visibility!,
                  type: item.type!,
                }}
                collaborators={item.collaborators}
                draft={item.draft}
                numTerms={item.numItems}
                user={item.user}
              />
            ) : (
              <FolderCard
                folder={{ ...item }}
                numSets={item.numItems}
                user={item.user}
              />
            )}
            {item.entityType == "set" && !item.draft && (
              <Button
                as={Link}
                href={`/${item.id}/learn`}
                position="absolute"
                bottom="3"
                right="3"
                // Above the link that covers the whole card
                zIndex={26}
                h="44px"
                leftIcon={<IconBrain size={18} />}
              >
                Learn
              </Button>
            )}
          </GridItem>
        ))}
      </Grid>
    </Stack>
  );
};
