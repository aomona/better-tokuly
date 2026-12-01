import NativeSegmentedControl, {
  type SegmentedControlProps,
} from "@react-native-segmented-control/segmented-control";
import { type ComponentType, useEffect, useRef, useState } from "react";
import { ScrollView, type ScrollViewInstance, View } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { useTheme } from "#/lib/theme";

export interface TabItem<T extends string> {
  value: T;
  label: string;
  /** A small count after the label: what waits in that view. */
  badge?: number;
}

/**
 * The package's control as a component of its props. Its typings declare it
 * as a class React 19's types do not take, and leave out `testIDS` (a test ID
 * per segment), which iOS and Android both support.
 */
const SegmentedControl = NativeSegmentedControl as unknown as ComponentType<
  SegmentedControlProps & { testIDS?: string[] }
>;

/**
 * Room for one segment's label at the control's 14px: a Japanese character
 * runs about as wide as the font size, a Latin one a little over half of it.
 */
const segmentWidth = (label: string) =>
  Math.max(
    56,
    [...label].reduce((width, character) => width + (character > "\u2e7f" ? 14 : 8.5), 32),
  );

const FADE = 28;

/** The rail's edge fading into the screen's background: there is more that way. */
function Fade({ side, color }: { side: "left" | "right"; color: string }) {
  const id = `tabs-fade-${side}`;
  return (
    <View
      pointerEvents="none"
      className={`absolute top-0 bottom-0 ${side === "left" ? "left-0" : "right-0"}`}
      style={{ width: FADE }}
    >
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient
            id={id}
            x1={side === "left" ? "1" : "0"}
            y1="0"
            x2={side === "left" ? "0" : "1"}
            y2="0"
          >
            <Stop offset="0" stopColor={color} stopOpacity={0} />
            <Stop offset="1" stopColor={color} stopOpacity={1} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

/**
 * The views of one screen (the web's `Tabs`), on the platform's segmented
 * control: UISegmentedControl on iOS, the package's own on Android, with the
 * platform's accessibility. A count that waits in a view is part of its
 * label. All segments are equally wide, each with room for the longest label;
 * when they do not fit, the rail scrolls sideways, its edges fade where there
 * is more, and the chosen view is scrolled into sight. A tab's test ID is `<testID>-<value>`.
 */
export function Tabs<T extends string>({
  items,
  value,
  onChange,
  testID,
}: {
  items: TabItem<NoInfer<T>>[];
  value: T;
  onChange(value: NoInfer<T>): void;
  testID: string;
}) {
  const { colors } = useTheme();
  const rail = useRef<ScrollViewInstance>(null);
  const [shown, setShown] = useState({ width: 0, x: 0 });
  const labels = items.map((item) => (item.badge ? `${item.label} ${item.badge}` : item.label));
  // Every segment is as wide as the others (the package's control, and UISegmentedControl as it
  // is configured): each gets room for the longest label.
  const segment = Math.max(0, ...labels.map(segmentWidth));
  const width = labels.length * segment;
  const selected = Math.max(
    0,
    items.findIndex((item) => item.value === value),
  );
  const overflows = shown.width > 0 && width > shown.width + 1;

  // biome-ignore lint/correctness/useExhaustiveDependencies: when the chosen view or the room changes, not on every scroll.
  useEffect(() => {
    if (!overflows) return;
    const start = selected * segment;
    if (start < shown.x) rail.current?.scrollTo({ x: start });
    else if (start + segment > shown.x + shown.width) {
      rail.current?.scrollTo({ x: start + segment - shown.width });
    }
  }, [selected, segment, shown.width, overflows]);

  return (
    <View className="shrink grow-0">
      <ScrollView
        ref={rail}
        horizontal
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={32}
        onLayout={(event) => {
          const measured = event.nativeEvent.layout.width;
          setShown((now) => (now.width === measured ? now : { ...now, width: measured }));
        }}
        onScroll={(event) => {
          const x = event.nativeEvent.contentOffset.x;
          setShown((now) => (now.x === x ? now : { ...now, x }));
        }}
      >
        <SegmentedControl
          testID={testID}
          testIDS={items.map((item) => `${testID}-${item.value}`)}
          values={labels}
          selectedIndex={selected}
          onChange={(event) => {
            const chosen = items[event.nativeEvent.selectedSegmentIndex];
            if (chosen && chosen.value !== value) onChange(chosen.value);
          }}
          backgroundColor={colors["surface-3"]}
          tintColor={colors.surface}
          fontStyle={{ color: colors["ink-soft"], fontSize: 14, fontWeight: "800" }}
          activeFontStyle={{ color: colors.ink, fontSize: 14, fontWeight: "900" }}
          style={{ width, height: 36 }}
        />
      </ScrollView>
      {overflows && shown.x > 1 && <Fade side="left" color={colors.bg} />}
      {overflows && shown.x + shown.width < width - 1 && <Fade side="right" color={colors.bg} />}
    </View>
  );
}
