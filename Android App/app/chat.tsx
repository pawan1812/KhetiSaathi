import React, { useState, useRef } from "react";
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
} from "react-native";
import { useRouter } from "expo-router";
import * as Speech from "expo-speech";
import { Send, Volume2, VolumeX, Bot, User, ShieldAlert } from "lucide-react-native";
import { useTheme } from "../src/theme";
import { useAppStore } from "../src/store/useAppStore";
import { ScreenHeader } from "../src/components/ui/ScreenHeader";
import { askCropDoctorBackend } from "../src/services/aiService";

interface ChatMsg {
  id: string;
  role: "user" | "assistant";
  content: string;
  isOffline?: boolean;
}

export default function ChatRouteScreen() {
  const router = useRouter();
  const { palette, font } = useTheme();
  const user = useAppStore((s) => s.user);
  const language = useAppStore((s) => s.language);

  const scrollRef = useRef<any>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        language === "mr"
          ? "नमस्कार शेतकरी मित्र! मी तुमचा 'शेतीसाथी AI पीक डॉक्टर' आहे. पिके, खते, कीड नियंत्रण, हवामान किंवा योजनांबद्दल प्रश्न विचारा."
          : language === "hi"
          ? "नमस्कार किसान भाई! मैं आपका 'खेतीसाथी AI फसल डॉक्टर' हूँ। फसल, खाद, कीट, मौसम या सरकारी योजनाओं से जुड़ा कोई भी प्रश्न पूछें।"
          : "Namaste! I am KhetiSaathi AI Crop Doctor. Ask me about crops, soil health, fertilizers, irrigation, weather, or government schemes.",
    },
  ]);

  const quickPrompts =
    language === "mr"
      ? [
          "कापसावरील गुलाबी बोंडअळी कशी ओळखावी?",
          "सोयाबीन पिकासाठी पाणी नियोजन सांगा",
          "नॅनो युरिया वापरण्याचे फायदे काय आहेत?",
        ]
      : language === "hi"
      ? [
          "कपास में गुलाबी सुंडी की रोकथाम कैसे करें?",
          "सोयाबीन फसल में सिंचाई कब करें?",
          "नैनो यूरिया उपयोग के फायदे बताएं",
        ]
      : [
          "How to monitor cotton pink bollworm?",
          "Soybean irrigation best practices",
          "How does Nano Urea help save cost?",
        ];

  const handleSend = async (textOverride?: string) => {
    const query = (textOverride ?? input).trim();
    if (!query || loading) return;

    const userMsg: ChatMsg = { id: `u-${Date.now()}`, role: "user", content: query };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput("");
    setLoading(true);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);

    const res = await askCropDoctorBackend(
      nextHistory.map((m) => ({ role: m.role, content: m.content })),
      {
        name: user?.name,
        crops: user?.crops,
        district: user?.district,
        acres: user?.acres,
        language,
      }
    );

    const botMsg: ChatMsg = {
      id: `b-${Date.now()}`,
      role: "assistant",
      content: res.reply,
      isOffline: res.offlineFallback,
    };
    setMessages((prev) => [...prev, botMsg]);
    setLoading(false);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 120);
  };

  const toggleSpeak = (id: string, text: string) => {
    if (speakingId === id) {
      Speech.stop();
      setSpeakingId(null);
      return;
    }
    Speech.stop();
    setSpeakingId(id);
    Speech.speak(text, {
      language: language === "mr" ? "mr-IN" : language === "hi" ? "hi-IN" : "en-IN",
      rate: 0.9,
      onDone: () => setSpeakingId(null),
      onError: () => setSpeakingId(null),
    });
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: palette.background }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScreenHeader
        title={language === "mr" ? "AI पीक डॉक्टर" : language === "hi" ? "AI फसल डॉक्टर" : "AI Crop Doctor"}
        subtitle="Marathi • Hindi • English"
        onBack={() => router.back()}
      />

      {/* Safety Notice */}
      <View style={[styles.safetyBar, { backgroundColor: palette.surfaceElevated, borderBottomColor: palette.borderSubtle }]}>
        <ShieldAlert size={14} color={palette.primary} />
        <Text style={[styles.safetyText, { color: palette.textSecondary }]} numberOfLines={2}>
          {language === "mr"
            ? "AI सल्ला माहितीसाठी आहे; रासायनिक औषध मात्रेसाठी KVK (1800-180-1551) चा सल्ला घ्या."
            : "AI-assisted guidance. Verify chemical doses with your local KVK officer (1800-180-1551)."}
        </Text>
      </View>

      <ScrollView
        ref={scrollRef}
        style={{ flex: 1 }}
        contentContainerStyle={styles.msgList}
        showsVerticalScrollIndicator={false}
      >
        {messages.map((msg) => {
          const isUser = msg.role === "user";
          return (
            <View
              key={msg.id}
              style={[
                styles.bubble,
                {
                  alignSelf: isUser ? "flex-end" : "flex-start",
                  backgroundColor: isUser ? palette.primary : palette.surface,
                  borderColor: isUser ? palette.primary : palette.borderSubtle,
                },
              ]}
            >
              <View style={styles.bubbleTop}>
                {isUser ? (
                  <User size={13} color="#E8EDDF" />
                ) : (
                  <Bot size={14} color={palette.primary} />
                )}
                <Text
                  style={{
                    fontSize: 10,
                    color: isUser ? "#E8EDDF" : palette.textMuted,
                    fontFamily: font("bold"),
                    flex: 1,
                  }}
                >
                  {isUser ? user?.name || "Farmer" : "KhetiSaathi AI"}
                </Text>
                {!isUser ? (
                  <TouchableOpacity onPress={() => toggleSpeak(msg.id, msg.content)}>
                    {speakingId === msg.id ? (
                      <VolumeX size={15} color={palette.primary} />
                    ) : (
                      <Volume2 size={15} color={palette.primary} />
                    )}
                  </TouchableOpacity>
                ) : null}
              </View>
              <Text
                style={{
                  fontSize: 13.5,
                  lineHeight: 20,
                  color: isUser ? "#FFFFFF" : palette.text,
                  fontFamily: font("regular"),
                }}
              >
                {msg.content}
              </Text>
            </View>
          );
        })}

        {loading ? (
          <View style={[styles.loadingBubble, { backgroundColor: palette.surface }]}>
            <ActivityIndicator size="small" color={palette.primary} />
            <Text style={{ fontSize: 12, color: palette.textSecondary }}>
              {language === "mr" ? "उत्तर तयार होत आहे..." : "Consulting AI gateway..."}
            </Text>
          </View>
        ) : null}
      </ScrollView>

      {/* Quick Prompts */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.quickRow}>
        {quickPrompts.map((qp) => (
          <TouchableOpacity
            key={qp}
            onPress={() => handleSend(qp)}
            style={[styles.quickPill, { backgroundColor: palette.surface, borderColor: palette.border }]}
          >
            <Text style={{ fontSize: 11, color: palette.primary, fontFamily: font("semiBold") }}>{qp}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Input Bar */}
      <View style={[styles.inputBar, { backgroundColor: palette.surface, borderTopColor: palette.border }]}>
        <TextInput
          style={[styles.textInput, { color: palette.text, backgroundColor: palette.surfaceMuted }]}
          placeholder={language === "mr" ? "तुमचा शेती विषयक प्रश्न लिहा..." : "Ask a farming question..."}
          placeholderTextColor={palette.textMuted}
          value={input}
          onChangeText={setInput}
          onSubmitEditing={() => handleSend()}
        />
        <TouchableOpacity
          onPress={() => handleSend()}
          disabled={loading || !input.trim()}
          style={[styles.sendBtn, { backgroundColor: palette.primary, opacity: !input.trim() ? 0.5 : 1 }]}
        >
          <Send size={18} color="#FFFFFF" />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safetyBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderBottomWidth: 1,
    gap: 8,
  },
  safetyText: { flex: 1, fontSize: 11 },
  msgList: { padding: 14, gap: 10 },
  bubble: {
    maxWidth: "86%",
    borderRadius: 18,
    borderWidth: 1,
    padding: 12,
    gap: 6,
  },
  bubbleTop: { flexDirection: "row", alignItems: "center", gap: 6 },
  loadingBubble: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    gap: 8,
  },
  quickRow: { paddingHorizontal: 12, paddingVertical: 8, gap: 8 },
  quickPill: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, borderWidth: 1 },
  inputBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
    gap: 8,
  },
  textInput: {
    flex: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
});
