import { useRouter } from "next/router";
import React from "react";

import { richTextToHtml } from "@quenti/lib/editor";
import { type RouterOutputs, api } from "@quenti/trpc";

import { type Context, editorEventChannel } from "../../events/editor";
import {
  type ClientTerm,
  type SetEditorStore,
  SetEditorStoreContext,
  createSetEditorStore,
} from "../../stores/use-set-editor-store";
import { createSaveQueue, matchImportedIds } from "../../utils/save-queue";

// By default, saves made offline wait silently for the connection
const failOffline = { networkMode: "always" } as const;

/** Errors of the server about the save itself will not go away by retrying */
const canRetrySave = (error: unknown) => {
  const status = (error as { data?: { httpStatus?: number } }).data?.httpStatus;
  return !status || ![400, 403, 404, 412].includes(status);
};

export const EditorContextLayer: React.FC<
  React.PropsWithChildren<{
    data:
      | RouterOutputs["studySets"]["byId"]
      | RouterOutputs["studySets"]["getAutosave"];
    mode: "create" | "edit";
  }>
> = ({ data, mode, children }) => {
  const router = useRouter();
  const storeRef = React.useRef<SetEditorStore>();

  const [savedLocally, setSavedLocally] = React.useState(false);

  const showSaveError = (error: unknown) =>
    storeRef
      .current!.getState()
      .setSaveError(
        canRetrySave(error)
          ? `Changes not saved. Check your connection, then tap ${
              mode == "edit" ? "Done" : "Create"
            } to retry.`
          : (error as Error).message,
      );

  const [isSavingQueue, setIsSavingQueue] = React.useState(false);
  // Cards can be edited, moved or deleted before the server has assigned their
  // id, so saves run in order and look up the id by client key when they start
  const [queue] = React.useState(() =>
    createSaveQueue({
      onStart: () => {
        storeRef.current!.getState().setSaveError(undefined);
        setIsSavingQueue(true);
      },
      onFinish: () => setIsSavingQueue(false),
      onError: showSaveError,
      canRetry: canRetrySave,
    }),
  );
  const enqueue = queue.add;
  const serverIds = React.useRef(new Map<string, string>());
  const getServerId = (id: string) => serverIds.current.get(id) ?? id;
  const findTerm = (id: string) =>
    storeRef
      .current!.getState()
      .terms.find((x) => x.id === id || x.clientKey === id);

  const apiCreate = api.studySets.create.useMutation({
    ...failOffline,
    onSuccess: async (data) => {
      await router.push(`/${data.id}`);
    },
    onError: (e) => {
      storeRef.current!.getState().setIsLoading(false);
      showSaveError(e);
    },
  });
  const apiEditSet = api.studySets.edit.useMutation(failOffline);

  const apiSetClassesWithAccess = api.studySets.setAllowedClasses.useMutation();

  const apiAddTerm = api.terms.add.useMutation(failOffline);
  const apiBulkAddTerms = api.terms.bulkAdd.useMutation(failOffline);
  const apiBulkDeleteTerms = api.terms.bulkDelete.useMutation({
    ...failOffline,
    onSuccess: (_, { terms }) => {
      const state = storeRef.current!.getState();
      state.removeServerTerms(terms);
    },
  });
  const apiDeleteTerm = api.terms.delete.useMutation({
    ...failOffline,
    onSuccess: (data) => {
      const state = storeRef.current!.getState();
      state.removeServerTerms([data.deleted]);
    },
  });
  const apiEditTerm = api.terms.edit.useMutation(failOffline);
  const apiBulkEdit = api.terms.bulkEdit.useMutation(failOffline);
  const apiSetImage = api.terms.setImage.useMutation();
  const apiRemoveImage = api.terms.removeImage.useMutation();
  const apiReorderTerm = api.terms.reorder.useMutation(failOffline);

  const apiUploadImage = api.terms.uploadImage.useMutation({
    onSuccess: (jwt) => {
      editorEventChannel.emit("startUpload", jwt);
    },
  });
  const apiUploadImageComplete = api.terms.uploadImageComplete.useMutation({
    onSuccess: (data, { termId }) => {
      if (!data?.url) return;
      const state = storeRef.current!.getState();
      state.setImage(termId, data.url);
    },
  });

  const setServerIds = (ids: Map<string, string>) => {
    ids.forEach((id, clientKey) => serverIds.current.set(clientKey, id));
    storeRef.current!.setState((state) => ({
      terms: state.terms.map((x) =>
        ids.has(x.clientKey) ? { ...x, id: ids.get(x.clientKey)! } : x,
      ),
    }));
  };

  const addServerTerm = async (
    clientKey: string,
    term: Parameters<typeof apiAddTerm.mutateAsync>[0]["term"],
  ) => {
    const { created, merges } = await apiAddTerm.mutateAsync({
      studySetId: data.id,
      term,
    });

    const { terms, serverTerms, addServerTerms } = storeRef.current!.getState();
    const ids = new Map([[clientKey, created.id]]);
    for (const merge of merges) {
      const blank = terms.find((x) => x.rank === merge.rank);
      if (
        blank &&
        blank.clientKey !== clientKey &&
        !serverTerms.includes(blank.id)
      )
        ids.set(blank.clientKey, merge.id);
    }

    setServerIds(ids);
    addServerTerms([created.id].concat(merges.map((x) => x.id)));
  };

  const isSaving = isSavingQueue || apiSetClassesWithAccess.isLoading;

  React.useEffect(() => {
    const state = storeRef.current!.getState();
    state.setIsSaving(isSaving);
    if (isSaving) setSavedLocally(true);

    if (!isSaving && savedLocally && !state.saveError)
      state.setSavedAt(new Date());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSaving]);

  React.useEffect(() => {
    const retry = () => void queue.retry();

    window.addEventListener("online", retry);
    return () => window.removeEventListener("online", retry);
  }, [queue]);

  React.useEffect(() => {
    // Needed because IDs may be innacurate at the time the modal is opened
    const transform = (c: Context) => {
      const term = storeRef
        .current!.getState()
        .terms.find((x) => x.id === c.termId || x.clientKey === c.termId)!;

      return { termId: term.id, studySetId: c.studySetId };
    };

    const requestUploadUrl = (context: Context) =>
      apiUploadImage.mutate(transform(context));

    const complete = (context: Context) =>
      apiUploadImageComplete.mutate(transform(context));

    const setImage = (args: {
      context: Context;
      optimisticUrl: string;
      query?: string;
      index?: number;
    }) => {
      const context = transform(args.context);

      storeRef.current!.getState().setImage(context.termId, args.optimisticUrl);

      if (args.query !== undefined && args.index !== undefined) {
        apiSetImage.mutate({
          studySetId: context.studySetId,
          id: context.termId,
          query: args.query,
          index: args.index,
        });
      }
    };

    editorEventChannel.on("imageSelected", setImage);
    editorEventChannel.on("requestUploadUrl", requestUploadUrl);
    editorEventChannel.on("uploadComplete", complete);
    return () => {
      editorEventChannel.off("imageSelected", setImage);
      editorEventChannel.off("requestUploadUrl", requestUploadUrl);
      editorEventChannel.off("uploadComplete", complete);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!storeRef.current) {
    storeRef.current = createSetEditorStore(
      {
        ...data,
        terms: data.terms.map((x) => ({
          ...x,
          clientKey: x.id,
        })) as ClientTerm[],
        mode,
        serverTerms: data.terms.map((x) => x.id),
        collab: undefined,
      },
      {
        setClassesWithAccess: (classes) => {
          apiSetClassesWithAccess.mutate({
            studySetId: data.id,
            classIds: classes,
          });
        },
        bulkAddTerms: (terms, deleted, clientKeys) => {
          if (!!deleted?.length) {
            void enqueue(() =>
              apiBulkDeleteTerms.mutateAsync({
                studySetId: data.id,
                terms: deleted,
              }),
            );
          }

          void enqueue(async () => {
            const serverTerms = await apiBulkAddTerms.mutateAsync({
              studySetId: data.id,
              terms,
            });

            setServerIds(matchImportedIds(clientKeys ?? [], serverTerms));
            storeRef
              .current!.getState()
              .addServerTerms(serverTerms.map((x) => x.id));
          });
        },
        deleteTerm: (termId) => {
          void enqueue(async () => {
            const id = getServerId(termId);

            if (storeRef.current!.getState().serverTerms.includes(id))
              await apiDeleteTerm.mutateAsync({
                termId: id,
                studySetId: data.id,
              });
          });
        },
        editTerm: (
          termId,
          word,
          definition,
          wordRichText_,
          definitionRichText_,
        ) => {
          const term = findTerm(termId);
          if (!term) return;

          const values = {
            word,
            definition,
            wordRichText: wordRichText_
              ? richTextToHtml(wordRichText_)
              : undefined,
            definitionRichText: definitionRichText_
              ? richTextToHtml(definitionRichText_)
              : undefined,
          };

          void enqueue(async () => {
            const id = getServerId(termId);

            if (storeRef.current!.getState().serverTerms.includes(id)) {
              await apiEditTerm.mutateAsync({
                id,
                studySetId: data.id,
                ...values,
              });
            } else {
              await addServerTerm(term.clientKey, {
                ...values,
                rank: term.rank,
              });
            }
          });
        },
        removeImage: (id) => {
          apiRemoveImage.mutate({
            studySetId: data.id,
            id,
          });
        },
        reorderTerm: (termId, rank) => {
          const term = findTerm(termId);
          if (!term) return;

          void enqueue(async () => {
            const id = getServerId(termId);

            if (storeRef.current!.getState().serverTerms.includes(id)) {
              await apiReorderTerm.mutateAsync({
                studySetId: data.id,
                term: {
                  id,
                  rank,
                },
              });
            } else {
              await addServerTerm(term.clientKey, {
                word: term.word,
                definition: term.definition,
                rank,
              });
            }
          });
        },
        flipTerms: () => {
          const terms = storeRef.current!.getState().terms;

          void enqueue(async () => {
            await apiBulkEdit.mutateAsync({
              studySetId: data.id,
              terms: terms.map((x) => ({
                id: getServerId(x.id),
                word: x.word,
                definition: x.definition,
                wordRichText: x.wordRichText
                  ? richTextToHtml(x.wordRichText)
                  : undefined,
                definitionRichText: x.definitionRichText
                  ? richTextToHtml(x.definitionRichText)
                  : undefined,
              })),
            });
          });
        },
        onSubscribeDelegate: () => {
          void enqueue(async () => {
            const state = storeRef.current!.getState();

            await apiEditSet.mutateAsync({
              id: data.id,
              title: state.title,
              description: state.description,
              tags: state.tags,
              wordLanguage: state.wordLanguage,
              definitionLanguage: state.definitionLanguage,
              visibility: state.visibility,
            });
          });
        },
        retrySaves: () => void queue.retry(),
        onComplete: () => {
          const push = () => void router.push(`/${data.id}`);

          if (mode == "edit") push();
          else {
            storeRef.current!.getState().setIsLoading(true);
            apiCreate.mutate({ id: data.id });
          }
        },
      },
    );
  }

  return (
    <SetEditorStoreContext.Provider value={storeRef.current}>
      {children}
    </SetEditorStoreContext.Provider>
  );
};
