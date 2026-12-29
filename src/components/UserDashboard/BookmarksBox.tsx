"use client";

import { type GetLatestBookmarkRes } from "@/app/api/user/bookmark/latest/route";
import axios from "axios";
import { useSession } from "next-auth/react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { TopicColor } from "../TopicTag";

export default function BookmarksBox() {
  const session = useSession();
  const userEmail = session.data?.user.email;
  const [bookmarks, setBookmarks] = useState<GetLatestBookmarkRes>();
  const [error, setError] = useState(false);
  const requestedEmail = useRef<string | null>(null);

  useEffect(() => {
    if (!userEmail || requestedEmail.current === userEmail) return;
    requestedEmail.current = userEmail;

    axios
      .get<GetLatestBookmarkRes>(
        `/api/user/bookmark/latest?user_email=${encodeURIComponent(userEmail)}&page_size=3`,
      )
      .then((response) => setBookmarks(response.data))
      .catch(() => setError(true));
  }, [userEmail]);

  return (
    <div className="m-3 flex w-full flex-col rounded-lg border-2 border-solid border-gray-200 bg-white p-4 text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100">
      <h1 className="text-xl font-semibold">Bookmarks</h1>
      <br />

      {error ? (
        <p>Unable to load bookmarks.</p>
      ) : bookmarks === undefined ? (
        <p>Loading...</p>
      ) : bookmarks.length === 0 ? (
        <p className="italic">You don't have any Bookmarks!</p>
      ) : (
        bookmarks.map((bookmark) => {
          const author = bookmark.story.storyContributions.find(
            (contribution) =>
              contribution.contributionType === "AUTHOR" &&
              contribution.contributor !== null,
          )?.contributor;
          const topic = bookmark.story.topics[0];
          const tagColor = topic ? TopicColor(topic) : "#696969";

          return (
            <div key={bookmark.id}>
              <div className="flex items-center">
                <Image
                  src={bookmark.story.thumbnailUrl}
                  width={36}
                  height={36}
                  alt="thumbnail of article"
                  className="mx-3 aspect-square rounded-md object-cover"
                />

                <div className="flex w-full items-center justify-between">
                  <div className="ml-3 flex flex-col">
                    <h2 className="text-sm font-semibold">
                      {bookmark.story.title}
                    </h2>
                    {author && (
                      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                        By {author.firstName} {author.lastName}
                      </p>
                    )}
                  </div>

                  {topic && (
                    <p
                      style={
                        {
                          "--customColor": tagColor,
                        } as React.CSSProperties
                      }
                      className="py-.5 mx-3 rounded-full bg-[var(--customColor)] px-1.5 text-[.6rem] text-white"
                    >
                      {topic}
                    </p>
                  )}
                </div>
              </div>
              <hr className="solid my-3 border-[#D6D6D6]" />
            </div>
          );
        })
      )}
    </div>
  );
}
