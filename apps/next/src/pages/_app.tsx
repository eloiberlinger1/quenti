import Head from "next/head";

import { api } from "@quenti/trpc";

import type { AppProps } from "../common/app-providers";
import "../styles/globals.css";

const App = (props: AppProps) => {
  const { Component, pageProps } = props;

  return (
    <>
      <Head>
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, viewport-fit=cover"
        />
      </Head>
      {Component.PageWrapper !== undefined ? (
        Component.PageWrapper(props)
      ) : (
        <Component {...pageProps} />
      )}
    </>
  );
};

export default api.withTRPC(App);
