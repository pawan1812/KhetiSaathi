import React, { useState } from "react";
import { View, Text, ScrollView, TextInput, RefreshControl, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { MessageSquare, ThumbsUp, Send } from "lucide-react-native";
import { useTheme } from "../src/theme";
import { useAppStore } from "../src/store/useAppStore";
import { ScreenHeader } from "../src/components/ui/ScreenHeader";
import { PremiumCard } from "../src/components/ui/PremiumCard";
import { PrimaryButton } from "../src/components/ui/PrimaryButton";
import { StatusPill } from "../src/components/ui/StatusPill";
import { fetchExpertsQA, postExpertQuestion } from "../src/services/dataSyncService";

export default function ExpertsRoute() {
  const router = useRouter();
  const { palette, font } = useTheme();
  const user = useAppStore((s) => s.user);
  const language = useAppStore((s) => s.language);

  const [crop, setCrop] = useState(user?.crops?.[0] || "Cotton");
  const [question, setQuestion] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { data, isFetching, refetch } = useQuery({
    queryKey: ["experts-qa"],
    queryFn: fetchExpertsQA,
  });

  const handleSubmit = async () => {
    if (!question.trim()) return;
    setSubmitting(true);
    await postExpertQuestion({
      question: question.trim(),
      crop,
      farmerName: user?.name,
      location: user?.district,
    });
    setSubmitting(false);
    setQuestion("");
    refetch();
  };

  return (
    <View style={[styles.container, { backgroundColor: palette.background }]}>
      <ScreenHeader
        title={language === "mr" ? "तज्ज्ञ प्रश्नोत्तरे (Q&A)" : "Experts Corner"}
        subtitle="MPKV Rahuri & PDKV Akola Advisory Panel"
        onBack={() => router.back()}
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={isFetching} onRefresh={() => { refetch(); }} tintColor={palette.primary} />}
      >
        <PremiumCard padding={16} style={{ gap: 10 }}>
          <Text style={{ fontSize: 14, color: palette.text, fontFamily: font("bold") }}>
            {language === "mr" ? "कृषी शास्त्रज्ञांना प्रश्न विचारा" : "Ask an Agronomist"}
          </Text>
          <TextInput
            style={[styles.input, { color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceMuted }]}
            placeholder="Crop (e.g. Onion, Cotton, Soybean)"
            placeholderTextColor={palette.textMuted}
            value={crop}
            onChangeText={setCrop}
          />
          <TextInput
            style={[styles.input, { color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceMuted, minHeight: 72 }]}
            placeholder="Describe symptoms or your farming question..."
            placeholderTextColor={palette.textMuted}
            multiline
            value={question}
            onChangeText={setQuestion}
          />
          <PrimaryButton
            title={language === "mr" ? "प्रश्न पाठवा" : "Submit Question"}
            onPress={handleSubmit}
            loading={submitting}
            icon={<Send size={15} color="#FFFFFF" />}
            fullWidth
          />
        </PremiumCard>

        {(data?.questions || []).map((q) => (
          <PremiumCard key={q.id} padding={16} style={{ gap: 8 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <StatusPill label={q.crop} tone="olive" icon={<MessageSquare size={11} color={palette.primary} />} />
              <Text style={{ fontSize: 11, color: palette.textMuted }}>{q.date}</Text>
            </View>
            <Text style={{ fontSize: 14, color: palette.text, fontFamily: font("bold") }}>
              {q.question[language] || q.question.en}
            </Text>
            <Text style={{ fontSize: 11, color: palette.textMuted }}>
              Asked by {q.askedBy} ({q.location})
            </Text>
            <View style={[styles.ansBox, { backgroundColor: palette.surfaceElevated }]}>
              <Text style={{ fontSize: 11, color: palette.primary, fontFamily: font("bold") }}>
                {q.expertName} • {q.expertTitle}
              </Text>
              <Text style={{ fontSize: 12.5, color: palette.text, lineHeight: 19, marginTop: 4 }}>
                {q.answer[language] || q.answer.en}
              </Text>
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
              <ThumbsUp size={13} color={palette.textMuted} />
              <Text style={{ fontSize: 11, color: palette.textMuted }}>{q.upvotes} farmers found helpful</Text>
            </View>
          </PremiumCard>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 16, paddingBottom: 32, gap: 12 },
  input: { borderWidth: 1, borderRadius: 12, padding: 10, fontSize: 13 },
  ansBox: { padding: 12, borderRadius: 14 },
});
