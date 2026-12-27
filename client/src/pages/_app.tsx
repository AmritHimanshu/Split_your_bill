
import "@/styles/globals.css";
import type { AppProps } from "next/app";
import Head from "next/head";
import ReduxProvider from "@/store/redux-provider";

export default function App({ Component, pageProps }: AppProps) {
  return (
    <>
      <Head>
        <title>Split Your Bill | Manage Shared Expenses</title>

        <meta
          name="description"
          content="Split expenses with friends, manage shared bills, track payments, and easily see who owes what."
        />

        <meta
          name="viewport"
          content="width=device-width, initial-scale=1"
        />

        <meta name="theme-color" content="#059669" />

        <meta name="color-scheme" content="light" />

        <link rel="icon" href="/favicon.png" />
      </Head>

      <ReduxProvider>
        <Component {...pageProps} />
      </ReduxProvider>
    </>
  );
}
