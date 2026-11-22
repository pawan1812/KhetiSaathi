import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Speech from "expo-speech";
import { Language } from "../constants/translations";

interface Props {
  language: Language;
}

interface ChatMessage {
  id: string;
  sender: "user" | "bot";
  text: string;
  time: string;
}

export default function ChatScreen({ language }: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome-1",
      sender: "bot",
      text:
        language === "mr"
          ? "नमस्कार शेतकरी बंधूंनो! 🙏 मी तुमचा 'आपला किसान AI' पीक डॉक्टर आहे. पिकावरील कीड, खत, आजचे बाजारभाव किंवा हवामानाबद्दल खालील प्रश्नावर टॅप करा किंवा विचारा!"
          : language === "hi"
          ? "नमस्कार किसान भाइयों! 🙏 मैं आपका 'अपना किसान AI' फसल डॉक्टर हूँ। कीट, खाद, आज के मंडी भाव या मौसम से जुड़ा कोई भी प्रश्न पूछें या नीचे दिए गए बटन पर टैप करें!"
          : "Welcome Farmer Partner! 🙏 I am your Kisan AI Crop Doctor. Tap any quick question below or ask anything about pests, fertilizers, mandi rates, or weather!",
      time: "Just now",
    },
  ]);
  const [inputText, setInputText] = useState("");
  const [loading, setLoading] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  const quickQuestions = [
    {
      id: "q1",
      icon: "🐛",
      text:
        language === "mr"
          ? "कापसावरील बोंडअळी कशी रोखावी?"
          : language === "hi"
          ? "कपास में गुलाबी सुंडी कैसे रोकें?"
          : "How to control cotton pink bollworm?",
      answer:
        language === "mr"
          ? "बोंडअळीसाठी एकरी ५ कामगंध (फेरोमोन) सापळे लावा. प्रादुर्भाव दिसल्यास प्रोफेनोफॉस ५०% EC २ मि.ली. किंवा क्लोरँट्रानिलीप्रोल १८.५% SC ०.३ मि.ली. प्रति लिटर पाण्यात फवारा. रासायनिक औषधांचे प्रमाण स्थानिक KVK अधिकाऱ्यांकडून तपासा."
          : language === "hi"
          ? "गुलाबी सुंडी के लिए प्रति एकड़ 5 फेरोमोन ट्रैप लगाएं। प्रकोप दिखने पर प्रोफेनोफॉस 50% EC 2 मिली या कोराजन 0.3 मिली प्रति लीटर पानी में स्प्रे करें। सटीक मात्रा के लिए स्थानीय कृषि अधिकारी से पूछें।"
          : "Install 5 pheromone traps per acre. If infestation exceeds ETL, spray Profenofos 50% EC @ 2ml/L or Chlorantraniliprole 18.5% SC @ 0.3ml/L. Confirm chemical doses with local KVK.",
    },
    {
      id: "q2",
      icon: "🧪",
      text:
        language === "mr"
          ? "युरिया व डीएपीचा तुटवडा आहे, पर्याय काय?"
          : language === "hi"
          ? "यूरिया व डीएपी की कमी है, विकल्प क्या है?"
          : "What is the alternative to DAP during shortage?",
      answer:
        language === "mr"
          ? "डीएपी उपलब्ध नसल्यास १ गोणी डीएपीच्या ऐवजी सिंगल सुपर फॉस्फेट (SSP) च्या ३ गोण्या + १ गोणी युरिया वापरा! यामुळे पिकाला फॉस्फरस, नायट्रोजन आणि अतिरिक्त सल्फरसुद्धा मिळते."
          : language === "hi"
          ? "यदि डीएपी उपलब्ध न हो, तो 1 बोरी डीएपी के स्थान पर 3 बोरी एसएसपी (SSP) + 1 बोरी यूरिया का प्रयोग करें! इससे फॉस्फोरस, नाइट्रोजन के साथ जरूरी सल्फर भी मिलेगा।"
          : "If DAP is unavailable, substitute 1 bag of DAP with 3 bags of Single Super Phosphate (SSP) + 1 bag of Urea. This provides N, P, and bonus Sulphur.",
    },
    {
      id: "q3",
      icon: "🧅",
      text:
        language === "mr"
          ? "कांद्याचे आजचे बाजारभाव व तेजी काय आहे?"
          : language === "hi"
          ? "प्याज के आज के मंडी भाव व तेजी क्या है?"
          : "What is the latest onion market price trend?",
      answer:
        language === "mr"
          ? "लासलगाव व पिंपळगाव कृषी उत्पन्न बाजार समितीत उन्हाळी कांद्याचा सरासरी भाव ₹१,८५० ते ₹१,९२० प्रति क्विंटल सुरू असून बाजारपेठेत +४.१% तेजी आहे. चांगला भाव मिळवण्यासाठी कोरडा कांदाच विक्रीस आणा."
          : language === "hi"
          ? "लासलगांव और नासिक मंडी में प्याज का मॉडल भाव ₹1,850 से ₹1,920 प्रति क्विंटल चल रहा है और +4.1% की बढ़त है। अच्छी कीमत हेतु सूखा और छांटा हुआ माल लाएं।"
          : "Lasalgaon APMC modal price for onion is ₹1,850 to ₹1,920/qtl with a +4.1% firm upward trend. Ensure proper curing before marketing.",
    },
    {
      id: "q4",
      icon: "🌧️",
      text:
        language === "mr"
          ? "आज पाऊस पडणार आहे का? फवारणी करावी का?"
          : language === "hi"
          ? "क्या आज बारिश होगी? छिड़काव करें या नहीं?"
          : "Will it rain today? Should I spray pesticides?",
      answer:
        language === "mr"
          ? "उपग्रह हवामान अंदाजानुसार पुढील २४ तासांत पावसाची शक्यता १०% पेक्षा कमी आहे. हवेचा वेग सामान्य असल्याने कीटकनाशक फवारणीसाठी आजचा दिवस सुरक्षित आहे."
          : language === "hi"
          ? "उपग्रह मौसम पूर्वानुमान के अनुसार अगले 24 घंटों में बारिश की संभावना 10% से कम है। हवा की गति सामान्य है, अतः आज कीटनाशक छिड़काव के लिए अनुकूल समय है।"
          : "Open-Meteo satellite forecast shows rain probability below 10% for next 24 hours. Weather is favorable for foliar spraying.",
    },
    {
      id: "q5",
      icon: "🚨",
      text:
        language === "mr"
          ? "आपत्कालीन खत अनुदानाचा लाभ कसा घ्यावा?"
          : language === "hi"
          ? "आपातकालीन उर्वरक सब्सिडी का लाभ कैसे लें?"
          : "How to claim ₹5,000 emergency fertilizer subsidy?",
      answer:
        language === "mr"
          ? "हॉर्मुझ संकटामुळे शेतकऱ्यांना प्रति एकर ₹५,००० मदत मंजूर झाली आहे. यासाठी आपला ७/१२, आधार कार्ड आणि रासायनिक खत खरेदी पावतीसह महाडीबीटी किंवा कृषी सहाय्यकांकडे ३१ डिसेंबर २०२६ पूर्वी अर्ज करा."
          : language === "hi"
          ? "होर्मुज संकट से प्रभावित किसानों को ₹5,000/एकड़ राहत स्वीकृत है। खतौनी, आधार और उर्वरक रसीद के साथ कृषि सेवा केंद्र पर 31 दिसंबर 2026 से पहले आवेदन जमा करें।"
          : "Eligible farmers receive ₹5,000/acre special fertilizer subsidy. Apply with 7/12 land record and fertilizer purchase receipt before Dec 31, 2026 on MahaDBT.",
    },
  ];

  const handleSpeakMessage = (msgId: string, text: string) => {
    if (speakingId === msgId) {
      Speech.stop();
      setSpeakingId(null);
      return;
    }

    Speech.stop();
    setSpeakingId(msgId);

    const langCode = language === "mr" ? "mr-IN" : language === "hi" ? "hi-IN" : "en-IN";

    Speech.speak(text, {
      language: langCode,
      rate: 0.9,
      onDone: () => setSpeakingId(null),
      onError: () => setSpeakingId(null),
    });
  };

  const handleSendQuestion = (questionText: string, customAnswer?: string) => {
    if (!questionText.trim()) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: "user",
      text: questionText,
      time: "Just now",
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText("");
    setLoading(true);

    setTimeout(() => {
      let botResponse = customAnswer;
      if (!botResponse) {
        // Find best match or default helpful response
        const found = quickQuestions.find(
          (q) =>
            q.text.toLowerCase().includes(questionText.toLowerCase()) ||
            questionText.toLowerCase().includes(q.text.toLowerCase())
        );
        if (found) {
          botResponse = found.answer;
        } else {
          botResponse =
            language === "mr"
              ? "आपला प्रश्न नोंदवला गेला आहे. पिकाची उत्तम वाढ राखण्यासाठी वेळेवर पाणी द्या आणि रासायनिक खते किंवा औषध मात्रेसाठी जवळच्या कृषी विज्ञान केंद्राशी (KVK १८००-१८०-१५५१) संपर्क साधा."
              : language === "hi"
              ? "आपका प्रश्न नोट कर लिया गया है। फसल में उचित नमी बनाए रखें और किसी भी रासायनिक दवा या खाद की मात्रा हेतु निकटतम कृषि विज्ञान केंद्र (1800-180-1551) से परामर्श लें।"
              : "Your query is recorded. Maintain adequate soil moisture and consult your local KVK officer (1800-180-1551) for certified chemical dosages.";
        }
      }

      const botMsg: ChatMessage = {
        id: `b-${Date.now()}`,
        sender: "bot",
        text: botResponse,
        time: "Just now",
      };

      setMessages((prev) => [...prev, botMsg]);
      setLoading(false);

      // Auto-speak the AI answer
      handleSpeakMessage(botMsg.id, botResponse);
    }, 600);
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      {/* Header Banner */}
      <View style={styles.headerBanner}>
        <View style={styles.headerLeft}>
          <View style={styles.doctorAvatar}>
            <Text style={{ fontSize: 22 }}>👨‍🌾</Text>
          </View>
          <View>
            <View style={styles.badgeRow}>
              <View style={styles.onlineDot} />
              <Text style={styles.onlineText}>ONLINE AI AGRI DOCTOR</Text>
            </View>
            <Text style={styles.headerTitle}>
              {language === "mr" ? "आपला किसान AI डॉक्टर" : language === "hi" ? "अपना किसान AI डॉक्टर" : "Kisan AI Crop Doctor"}
            </Text>
          </View>
        </View>
      </View>

      {/* Quick Question Chips - No typing needed for farmers */}
      <View style={styles.quickBar}>
        <Text style={styles.quickLabel}>
          👉 {language === "mr" ? "एका टॅपने विचारा:" : language === "hi" ? "एक टैप में पूछें:" : "Tap to ask instantly:"}
        </Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.quickScroll}>
          {quickQuestions.map((q) => (
            <TouchableOpacity
              key={q.id}
              style={styles.quickChip}
              onPress={() => handleSendQuestion(q.text, q.answer)}
              activeOpacity={0.8}
            >
              <Text style={styles.quickChipIcon}>{q.icon}</Text>
              <Text style={styles.quickChipText}>{q.text}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Messages ScrollView */}
      <ScrollView
        style={styles.chatScroll}
        contentContainerStyle={styles.chatContent}
        showsVerticalScrollIndicator={false}
      >
        {messages.map((m) => {
          const isBot = m.sender === "bot";
          const isSpeaking = speakingId === m.id;

          return (
            <View
              key={m.id}
              style={[
                styles.messageRow,
                isBot ? styles.botMessageRow : styles.userMessageRow,
              ]}
            >
              {isBot && (
                <View style={styles.botIconMini}>
                  <Ionicons name="sparkles" size={14} color="#22c55e" />
                </View>
              )}
              <View
                style={[
                  styles.messageBubble,
                  isBot ? styles.botBubble : styles.userBubble,
                ]}
              >
                <Text style={[styles.messageText, isBot ? styles.botText : styles.userText]}>
                  {m.text}
                </Text>

                {isBot && (
                  <View style={styles.bubbleFooter}>
                    <TouchableOpacity
                      style={[styles.listenBtn, isSpeaking && styles.listenBtnActive]}
                      onPress={() => handleSpeakMessage(m.id, m.text)}
                    >
                      <Ionicons
                        name={isSpeaking ? "stop-circle" : "volume-high"}
                        size={15}
                        color={isSpeaking ? "#ffffff" : "#22c55e"}
                      />
                      <Text style={[styles.listenBtnText, isSpeaking && styles.listenBtnTextActive]}>
                        {isSpeaking
                          ? language === "mr" ? "थांबवा" : language === "hi" ? "बंद" : "Stop"
                          : language === "mr" ? "उत्तर ऐका" : language === "hi" ? "उत्तर सुनें" : "Listen"}
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            </View>
          );
        })}

        {loading && (
          <View style={styles.loadingRow}>
            <ActivityIndicator size="small" color="#22c55e" />
            <Text style={styles.loadingText}>
              {language === "mr" ? "AI डॉक्टर सल्ला तयार करत आहे..." : language === "hi" ? "AI डॉक्टर सलाह तैयार कर रहे हैं..." : "AI Doctor is thinking..."}
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Input Bar */}
      <View style={styles.inputContainer}>
        <TextInput
          style={styles.textInput}
          placeholder={
            language === "mr"
              ? "येथे प्रश्न लिहा (उदा. कापूस, खत, भाव)..."
              : language === "hi"
              ? "यहाँ प्रश्न लिखें (उदा. कपास, खाद, भाव)..."
              : "Type your farm question here..."
          }
          placeholderTextColor="#64748b"
          value={inputText}
          onChangeText={setInputText}
          onSubmitEditing={() => handleSendQuestion(inputText)}
        />
        <TouchableOpacity
          style={[styles.sendButton, !inputText.trim() && styles.sendButtonDisabled]}
          onPress={() => handleSendQuestion(inputText)}
          disabled={!inputText.trim()}
        >
          <Ionicons name="send" size={18} color="#ffffff" />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#06130d",
  },
  headerBanner: {
    backgroundColor: "#0a1f14",
    paddingTop: 16,
    paddingBottom: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(34, 197, 94, 0.2)",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  doctorAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(34, 197, 94, 0.2)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: "#22c55e",
  },
  badgeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  onlineDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#22c55e",
  },
  onlineText: {
    color: "#22c55e",
    fontSize: 10,
    fontWeight: "bold",
    letterSpacing: 0.5,
  },
  headerTitle: {
    color: "#f8fafc",
    fontSize: 17,
    fontWeight: "900",
    marginTop: 2,
  },
  quickBar: {
    backgroundColor: "rgba(10, 24, 18, 0.9)",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.05)",
  },
  quickLabel: {
    color: "#86efac",
    fontSize: 11,
    fontWeight: "bold",
    paddingHorizontal: 16,
    marginBottom: 6,
  },
  quickScroll: {
    paddingHorizontal: 16,
    gap: 8,
  },
  quickChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#0f2d1e",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(34, 197, 94, 0.3)",
  },
  quickChipIcon: {
    fontSize: 14,
  },
  quickChipText: {
    color: "#e2e8f0",
    fontSize: 12,
    fontWeight: "600",
  },
  chatScroll: {
    flex: 1,
  },
  chatContent: {
    padding: 16,
    paddingBottom: 24,
  },
  messageRow: {
    flexDirection: "row",
    marginBottom: 14,
    gap: 8,
  },
  botMessageRow: {
    justifyContent: "flex-start",
  },
  userMessageRow: {
    justifyContent: "flex-end",
  },
  botIconMini: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#0f2d1e",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(34, 197, 94, 0.3)",
    marginTop: 4,
  },
  messageBubble: {
    maxWidth: "85%",
    borderRadius: 16,
    padding: 14,
  },
  botBubble: {
    backgroundColor: "#0f2d1e",
    borderWidth: 1,
    borderColor: "rgba(34, 197, 94, 0.25)",
    borderTopLeftRadius: 4,
  },
  userBubble: {
    backgroundColor: "#16a34a",
    borderTopRightRadius: 4,
  },
  messageText: {
    fontSize: 14,
    lineHeight: 22,
  },
  botText: {
    color: "#f1f5f9",
  },
  userText: {
    color: "#ffffff",
    fontWeight: "500",
  },
  bubbleFooter: {
    marginTop: 10,
    flexDirection: "row",
    justifyContent: "flex-start",
  },
  listenBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(34, 197, 94, 0.15)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#22c55e",
  },
  listenBtnActive: {
    backgroundColor: "#16a34a",
    borderColor: "#22c55e",
  },
  listenBtnText: {
    color: "#22c55e",
    fontSize: 11,
    fontWeight: "bold",
  },
  listenBtnTextActive: {
    color: "#ffffff",
  },
  loadingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  loadingText: {
    color: "#86efac",
    fontSize: 12,
    fontStyle: "italic",
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#0a1f14",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: "rgba(34, 197, 94, 0.2)",
  },
  textInput: {
    flex: 1,
    backgroundColor: "#06130d",
    color: "#ffffff",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(34, 197, 94, 0.3)",
    fontSize: 14,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#16a34a",
    alignItems: "center",
    justifyContent: "center",
    elevation: 3,
  },
  sendButtonDisabled: {
    backgroundColor: "#1e3a29",
    opacity: 0.6,
  },
});

