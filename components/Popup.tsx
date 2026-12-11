import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet } from 'react-native';

export type Anchor = { x: number; y: number; width: number; height: number };
export type PopupProps = { anchor: Anchor; onClose: () => void; onEnter: () => void; onLeave: () => void; children: ReactNode };

// iOS and Android: a bottom sheet. The web version is Popup.web.tsx.
export default function Popup({ onClose, children }: PopupProps) {
  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <ScrollView style={styles.sheet}>
          <Pressable>{children}</Pressable>
        </ScrollView>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.6)', padding: 12 },
  sheet: { flexGrow: 0, maxHeight: '80%' },
});
