/**
 * ScreenLayout - reusable wrapper replacing duplicated SafeAreaView + ScrollView pattern.
 */
import { ScrollView, StyleSheet, View, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '@/constants/theme';

type Props = {
  children: React.ReactNode;
  contentStyle?: ViewStyle;
  scrollable?: boolean;
  style?: ViewStyle;
};

export function ScreenLayout({ children, contentStyle, scrollable = true, style }: Props) {
  return (
    <View style={[styles.root, style]}>
      <SafeAreaView style={styles.safeTop} edges={['top']} />
      {scrollable ? (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[styles.defaultContent, contentStyle]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.scroll, contentStyle]}>{children}</View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.paper },
  safeTop: { backgroundColor: Colors.paper },
  scroll: { flex: 1 },
  defaultContent: { padding: 20, paddingTop: 12, paddingBottom: 140 },
});
