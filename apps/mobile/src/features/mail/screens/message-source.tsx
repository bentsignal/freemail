import { useRef, useState } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";

import type { EmailSourceLink } from "@freemail/features/mail";
import { extractEmailLinks, formatEmailSource } from "@freemail/features/mail";

import { Check, Copy } from "~/components/icons";
import { useColor } from "~/hooks/use-color";
import { openEmailLink } from "../lib/open-email-link";

const MONOSPACE = { fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace" };

export function MessageSource({
  html,
  text,
}: {
  html: string | undefined;
  text: string[];
}) {
  const links = extractEmailLinks(html);
  const source = getSourceText(html, text);
  const sourceLabel = html ? "HTML" : "Text";
  return (
    <View className="gap-5">
      <SourceLinks links={links} />
      <View className="gap-2">
        <SectionLabel>{sourceLabel}</SectionLabel>
        <View className="bg-muted rounded-xl p-3">
          <Text
            className="text-foreground text-[12px] leading-[17px]"
            selectable
            style={MONOSPACE}
          >
            {source}
          </Text>
        </View>
      </View>
    </View>
  );
}

function SourceLinks({ links }: { links: EmailSourceLink[] }) {
  if (links.length === 0) return null;
  return (
    <View className="gap-2">
      <SectionLabel>Links</SectionLabel>
      <View className="bg-muted rounded-xl">
        {links.map((link, index) => (
          <SourceLink isFirst={index === 0} key={link.href} link={link} />
        ))}
      </View>
    </View>
  );
}

function SourceLink({
  isFirst,
  link,
}: {
  isFirst: boolean;
  link: EmailSourceLink;
}) {
  const foreground = useColor("foreground");
  const [copied, setCopied] = useState(false);
  const resetTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  function copyLink() {
    setCopied(true);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    void Clipboard.setStringAsync(link.href);
    clearTimeout(resetTimer.current);
    resetTimer.current = setTimeout(() => setCopied(false), 1_500);
  }

  return (
    <View
      className={
        isFirst
          ? "flex-row items-center gap-2 py-3 pr-1 pl-3"
          : "border-border border-t-hairline flex-row items-center gap-2 py-3 pr-1 pl-3"
      }
    >
      <Pressable
        accessibilityHint="Opens the link"
        accessibilityRole="link"
        className="min-w-0 flex-1 gap-0.5 active:opacity-50"
        onPress={() => void openEmailLink(link.href)}
      >
        <Text className="text-foreground text-[15px] leading-5 font-semibold">
          {link.text || "Untitled link"}
        </Text>
        <Text
          className="text-muted-foreground text-[12px] leading-[17px]"
          style={MONOSPACE}
        >
          {link.href}
        </Text>
      </Pressable>
      <Pressable
        accessibilityLabel={copied ? "Link copied" : "Copy link"}
        accessibilityRole="button"
        className="size-11 items-center justify-center rounded-lg active:opacity-50"
        hitSlop={4}
        onPress={copyLink}
      >
        <CopyIcon color={foreground} copied={copied} />
      </Pressable>
    </View>
  );
}

function SectionLabel({ children }: { children: string }) {
  return (
    <Text className="text-muted-foreground text-[13px] leading-[18px]">
      {children}
    </Text>
  );
}

function CopyIcon({ color, copied }: { color: string; copied: boolean }) {
  if (copied) return <Check color={color} size={17} strokeWidth={2.5} />;
  return <Copy color={color} size={17} />;
}

function getSourceText(html: string | undefined, lines: string[]) {
  if (html) return formatEmailSource(html);
  const text = lines.join("\n").trim();
  if (text) return text;
  return "This message has no stored body.";
}
