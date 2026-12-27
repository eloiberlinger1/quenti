import { useRouter } from "next/router";
import React from "react";

import { Stack } from "@chakra-ui/react";

import { EditorGlobalStyles } from "../common/editor-global-styles";
import { ImportTermsModal } from "../components/import-terms-modal";
import { SearchImagesModal } from "../components/search-images-modal";
import { editorEventChannel } from "../events/editor";
import { useSetEditorContext } from "../stores/use-set-editor-store";
import { ButtonArea } from "./editor/button-area";
import { LanguageArea } from "./editor/language-area";
import { TermsListPure } from "./editor/terms-list";
import { TitleProperties } from "./editor/title-properties";
import { TopBar } from "./editor/top-bar";

export const SetEditor = () => {
  const router = useRouter();
  const [importOpen, setImportOpen] = React.useState(
    router.query.import !== undefined,
  );
  const [searchImagesOpen, setSearchImagesOpen] = React.useState(false);
  const bulkAddTerms = useSetEditorContext((s) => s.bulkAddTerms);

  const closeImport = () => {
    setImportOpen(false);
    // Otherwise, the dialog would open again after a reload
    if (router.query.import !== undefined)
      void router.replace(router.pathname, undefined, { shallow: true });
  };

  React.useEffect(() => {
    const open = () => setSearchImagesOpen(true);

    editorEventChannel.on("openSearchImages", open);
    return () => {
      editorEventChannel.off("openSearchImages", open);
    };
  }, []);

  return (
    <Stack spacing={8}>
      <ImportTermsModal
        isOpen={importOpen}
        onClose={closeImport}
        onImport={(terms) => {
          bulkAddTerms(terms);
          closeImport();
        }}
      />
      <SearchImagesModal
        isOpen={searchImagesOpen}
        onClose={() => {
          setSearchImagesOpen(false);
        }}
      />
      <TopBar />
      <TitleProperties />
      <ButtonArea onImportOpen={() => setImportOpen(true)} />
      <LanguageArea />
      <EditorGlobalStyles />
      <TermsListPure />
    </Stack>
  );
};

export const SetEditorPure = React.memo(SetEditor);
