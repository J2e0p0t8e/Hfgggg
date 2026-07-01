import { useState, useRef } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Platform,
  NativeScrollEvent,
  NativeSyntheticEvent,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import Svg, { Path, Circle, Rect, Line, Polyline, G, Defs, LinearGradient as SvgGradient, Stop, Ellipse } from "react-native-svg";
import { colors, spacing, textStyle, radius } from "@/constants/theme";

const { width: W } = Dimensions.get("window");

// ─── Illustrations SVG ────────────────────────────────────────────────────────

function IllustrationLightning() {
  return (
    <Svg width={180} height={180} viewBox="0 0 180 180">
      <Defs>
        <SvgGradient id="bg1" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={colors.brand[900]} />
            <Stop offset="1" stopColor={colors.brand[700]} />
        </SvgGradient>
        <SvgGradient id="bolt" x1="0" y1="0" x2="0.5" y2="1">
          <Stop offset="0" stopColor={colors.gold[300]} />
          <Stop offset="1" stopColor={colors.gold[600]} />
        </SvgGradient>
      </Defs>
      {/* Cercle fond */}
      <Circle cx={90} cy={90} r={80} fill="url(#bg1)" />
      {/* Cercle halo */}
      <Circle cx={90} cy={90} r={68} fill="none" stroke={colors.brand[600]} strokeWidth={1.5} strokeDasharray="6 4" />
      {/* Éclair */}
      <Path
        d="M100 28 L68 90 H90 L80 152 L118 82 H96 Z"
        fill="url(#bolt)"
        strokeLinejoin="round"
      />
      {/* Points satellites */}
      <Circle cx={32} cy={72} r={5} fill={colors.gold[300]} opacity={0.7} />
      <Circle cx={148} cy={108} r={4} fill={colors.gold[500]} opacity={0.6} />
      <Circle cx={55} cy={148} r={3} fill={colors.brand[400]} opacity={0.8} />
      <Circle cx={145} cy={50} r={3.5} fill={colors.gold[300]} opacity={0.5} />
      {/* Lignes de connexion */}
      <Line x1={32} y1={72} x2={68} y2={90} stroke={colors.gold[300]} strokeWidth={1} opacity={0.3} />
      <Line x1={148} y1={108} x2={118} y2={82} stroke={colors.gold[300]} strokeWidth={1} opacity={0.3} />
    </Svg>
  );
}

function IllustrationVault() {
  return (
    <Svg width={180} height={180} viewBox="0 0 180 180">
      <Defs>
        <SvgGradient id="bg2" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={colors.brand[900]} />
          <Stop offset="1" stopColor={colors.brand[700]} />
        </SvgGradient>
        <SvgGradient id="gold2" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={colors.gold[300]} />
          <Stop offset="1" stopColor={colors.gold[600]} />
        </SvgGradient>
      </Defs>
      <Circle cx={90} cy={90} r={80} fill="url(#bg2)" />
      {/* Coffre-fort — corps */}
      <Rect x={44} y={52} width={92} height={84} rx={10} fill={colors.brand[700]} stroke="url(#gold2)" strokeWidth={2.5} />
      {/* Charnières */}
      <Rect x={40} y={66} width={8} height={14} rx={3} fill={colors.gold[500]} />
      <Rect x={40} y={100} width={8} height={14} rx={3} fill={colors.gold[500]} />
      {/* Poignée centrale */}
      <Circle cx={90} cy={94} r={20} fill={colors.brand[900]} stroke="url(#gold2)" strokeWidth={2} />
      <Circle cx={90} cy={94} r={12} fill="none" stroke={colors.gold[500]} strokeWidth={2} />
      {/* Croix de la roue */}
      <Line x1={90} y1={82} x2={90} y2={106} stroke={colors.gold[500]} strokeWidth={2} />
      <Line x1={78} y1={94} x2={102} y2={94} stroke={colors.gold[500]} strokeWidth={2} />
      {/* Cadenas en haut */}
      <Rect x={80} y={34} width={20} height={22} rx={4} fill={colors.gold[500]} />
      <Path d="M83 34 Q83 22 90 22 Q97 22 97 34" fill="none" stroke={colors.gold[500]} strokeWidth={3} strokeLinecap="round" />
      <Circle cx={90} cy={47} r={3} fill={colors.brand[950]} />
      {/* Barre de progression */}
      <Rect x={55} y={126} width={70} height={5} rx={2.5} fill={colors.brand[600]} />
      <Rect x={55} y={126} width={45} height={5} rx={2.5} fill="url(#gold2)" />
    </Svg>
  );
}

function IllustrationOffline() {
  return (
    <Svg width={180} height={180} viewBox="0 0 180 180">
      <Defs>
        <SvgGradient id="bg3" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={colors.brand[900]} />
          <Stop offset="1" stopColor={colors.brand[700]} />
        </SvgGradient>
        <SvgGradient id="gold3" x1="0" y1="0" x2="0.5" y2="1">
          <Stop offset="0" stopColor={colors.gold[300]} />
          <Stop offset="1" stopColor={colors.gold[500]} />
        </SvgGradient>
      </Defs>
      <Circle cx={90} cy={90} r={80} fill="url(#bg3)" />

      {/* Téléphone gauche */}
      <Rect x={30} y={58} width={44} height={74} rx={8} fill={colors.brand[700]} stroke={colors.brand[400]} strokeWidth={1.5} />
      <Rect x={36} y={66} width={32} height={46} rx={3} fill={colors.brand[950]} />
      <Circle cx={52} cy={122} r={3} fill={colors.brand[400]} />

      {/* Téléphone droite */}
      <Rect x={106} y={58} width={44} height={74} rx={8} fill={colors.brand[700]} stroke={colors.brand[400]} strokeWidth={1.5} />
      <Rect x={112} y={66} width={32} height={46} rx={3} fill={colors.brand[950]} />
      <Circle cx={128} cy={122} r={3} fill={colors.brand[400]} />

      {/* QR code stylisé sur téléphone gauche */}
      <Rect x={40} y={70} width={10} height={10} rx={1.5} fill={colors.gold[500]} />
      <Rect x={53} y={70} width={10} height={10} rx={1.5} fill={colors.gold[500]} />
      <Rect x={40} y={83} width={10} height={10} rx={1.5} fill={colors.gold[500]} />
      <Rect x={53} y={83} width={4} height={4} rx={1} fill={colors.gold[300]} />
      <Rect x={60} y={83} width={4} height={4} rx={1} fill={colors.gold[300]} />
      <Rect x={53} y={90} width={10} height={3} rx={1} fill={colors.gold[300]} />

      {/* Onde de transfert */}
      <Path d="M78 88 Q90 76 102 88" fill="none" stroke="url(#gold3)" strokeWidth={2.5} strokeLinecap="round" />
      <Path d="M82 94 Q90 86 98 94" fill="none" stroke="url(#gold3)" strokeWidth={2} strokeLinecap="round" />
      <Path d="M86 100 Q90 96 94 100" fill="none" stroke="url(#gold3)" strokeWidth={2} strokeLinecap="round" />
      {/* Point central */}
      <Circle cx={90} cy={104} r={3.5} fill={colors.gold[500]} />

      {/* Icône wifi barré en haut (hors-ligne) */}
      <Path d="M82 46 Q90 39 98 46" fill="none" stroke={colors.brand[400]} strokeWidth={2} strokeLinecap="round" />
      <Path d="M78 42 Q90 34 102 42" fill="none" stroke={colors.brand[400]} strokeWidth={1.5} strokeLinecap="round" />
      <Line x1={80} y1={36} x2={100} y2={52} stroke={colors.error} strokeWidth={2} strokeLinecap="round" />
    </Svg>
  );
}

// ─── Données des slides ───────────────────────────────────────────────────────

const SLIDES = [
  {
    Illustration: IllustrationLightning,
    tag: 'Bitcoin Lightning',
    title: "Transferts\ninstantanés",
    body: "Envoyez et recevez des sats en moins d'une seconde, partout dans le monde, avec des frais quasi nuls. Pas de banque, pas d'intermédiaire.",
  },
  {
    Illustration: IllustrationVault,
    tag: "Épargne programmée",
    title: "Votre coffre\nBitcoin",
    body: "Créez des objectifs d'épargne verrouillés dans le temps. Vos fonds restent inaccessibles jusqu'à la date choisie — une discipline financière intégrée.",
  },
  {
    Illustration: IllustrationOffline,
    tag: "Réception hors-ligne",
    title: "Payez même\nsans réseau",
    body: "Générez des vouchers Cashu (eCash) et transmettez-les par SMS ou QR code. Le destinataire les échange en sats quand il est de retour en ligne.",
  },
];

// ─── Composant principal ──────────────────────────────────────────────────────

export default function WelcomeScreen() {
  const [activeSlide, setActiveSlide] = useState(0);
  const scrollRef = useRef<ScrollView>(null);

  function handleScroll(e: NativeSyntheticEvent<NativeScrollEvent>) {
    const idx = Math.round(e.nativeEvent.contentOffset.x / W);
    setActiveSlide(idx);
  }

  function goNext() {
    if (activeSlide < SLIDES.length - 1) {
      scrollRef.current?.scrollTo({ x: (activeSlide + 1) * W, animated: true });
    } else {
      router.replace("/(auth)/login");
    }
  }

  const isLast = activeSlide === SLIDES.length - 1;
  const Wrapper = Platform.OS === "web" ? View : SafeAreaView;

  return (
    <View style={styles.root}>
      <Wrapper style={styles.safe} edges={["top", "bottom"]}>

        {/* Bouton passer */}
        <TouchableOpacity
          style={styles.skipBtn}
          onPress={() => router.replace("/(auth)/login")}
          accessibilityLabel="Passer l'introduction"
        >
          <Text style={[textStyle("caption", colors.inkSoft)]}>Passer</Text>
        </TouchableOpacity>

        {/* Slides */}
        <ScrollView
          ref={scrollRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={handleScroll}
          scrollEventThrottle={16}
          style={styles.slider}
        >
          {SLIDES.map((slide, i) => (
            <View key={i} style={[styles.slide, { width: W }]}>
              {/* Illustration */}
              <View style={styles.illustrationWrap}>
                <slide.Illustration />
                {/* Halo */}
                <View style={styles.halo} />
              </View>

              {/* Tag */}
              <View style={styles.tag}>
                <View style={styles.tagDot} />
                <Text style={[textStyle('micro', colors.gold[600])]}>
                  {slide.tag.toUpperCase()}
                </Text>
              </View>

              {/* Titre */}
              <Text style={[textStyle("display", colors.ink), styles.title]}>
                {slide.title}
              </Text>

              {/* Body */}
              <Text style={[textStyle("body", colors.inkSoft), styles.body]}>
                {slide.body}
              </Text>
            </View>
          ))}
        </ScrollView>

        {/* Zone basse */}
        <View style={styles.bottom}>
          {/* Indicateurs */}
          <View style={styles.dots}>
            {SLIDES.map((_, i) => (
              <TouchableOpacity
                key={i}
                onPress={() =>
                  scrollRef.current?.scrollTo({ x: i * W, animated: true })
                }
                accessibilityLabel={`Aller au slide ${i + 1}`}
              >
                <View
                  style={[
                    styles.dot,
                    i === activeSlide ? styles.dotActive : styles.dotInactive,
                  ]}
                />
              </TouchableOpacity>
            ))}
          </View>

          {/* CTA principal */}
          <TouchableOpacity
            style={styles.ctaBtn}
            onPress={goNext}
            accessibilityLabel={isLast ? "Commencer" : "Suivant"}
            activeOpacity={0.85}
          >
            {/* Flèche SVG */}
            {isLast ? (
              <Text style={[textStyle("bodyMedium", colors.brand[950]), { fontWeight: "700" }]}>
                Créer mon compte
              </Text>
            ) : (
              <View style={styles.ctaContent}>
                <Text style={[textStyle("bodyMedium", colors.brand[950]), { fontWeight: "700" }]}>
                  Suivant
                </Text>
                <Svg width={18} height={18} viewBox="0 0 24 24">
                  <Polyline
                    points="9 18 15 12 9 6"
                    fill="none"
                    stroke={colors.brand[950]}
                    strokeWidth={2.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </Svg>
              </View>
            )}
          </TouchableOpacity>

          {/* Lien connexion */}
          <View style={styles.loginRow}>
            <Text style={[textStyle("caption", colors.inkSoft)]}>
              Déjà un compte ?{" "}
            </Text>
            <TouchableOpacity
              onPress={() => router.replace("/(auth)/login")}
              accessibilityLabel="Se connecter"
            >
              <Text
                style={[
                  textStyle("caption", colors.brand[600]),
                  { fontWeight: "600", textDecorationLine: "underline" },
                ]}
              >
                Se connecter
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Décoration coin bas-droite */}
        <View style={styles.cornerDeco} pointerEvents="none">
          <Svg width={120} height={120} viewBox="0 0 120 120">
            <Circle cx={120} cy={120} r={90} fill={colors.brand[100]} opacity={0.6} />
            <Circle cx={120} cy={120} r={55} fill={colors.brand[100]} opacity={0.4} />
          </Svg>
        </View>

        {/* Décoration coin haut-gauche */}
        <View style={styles.cornerDecoTop} pointerEvents="none">
          <Svg width={80} height={80} viewBox="0 0 80 80">
            <Circle cx={0} cy={0} r={60} fill={colors.brand[100]} opacity={0.5} />
          </Svg>
        </View>

      </Wrapper>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  safe: {
    flex: 1,
  },
  skipBtn: {
    alignSelf: "flex-end",
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.base,
    paddingBottom: spacing.sm,
    zIndex: 10,
  },
  slider: {
    flex: 1,
  },
  slide: {
    paddingHorizontal: spacing.xl,
    justifyContent: "center",
    gap: spacing.md,
  },
  illustrationWrap: {
    alignSelf: "center",
    marginBottom: spacing.lg,
    position: "relative",
  },
  halo: {
    position: "absolute",
    top: "15%",
    left: "15%",
    right: "15%",
    bottom: "15%",
    borderRadius: 999,
    backgroundColor: colors.brand[100],
    zIndex: -1,
  },
  tag: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  tagDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.gold[500],
  },
  title: {
    lineHeight: 40,
    letterSpacing: -0.5,
  },
  body: {
    lineHeight: 22,
    maxWidth: 340,
  },
  bottom: {
    paddingHorizontal: spacing.xl,
    paddingBottom: Platform.OS === "ios" ? spacing.lg : spacing.xl,
    gap: spacing.md,
  },
  dots: {
    flexDirection: "row",
    gap: spacing.sm,
    alignSelf: "center",
  },
  dot: {
    height: 6,
    borderRadius: 3,
  },
  dotActive: {
    width: 24,
    backgroundColor: colors.brand[700],
  },
  dotInactive: {
    width: 6,
    backgroundColor: colors.border,
  },
  ctaBtn: {
    backgroundColor: colors.gold[500],
    borderRadius: radius.button,
    minHeight: 52,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.xl,
  },
  ctaContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  loginRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingBottom: spacing.sm,
  },
  cornerDeco: {
    position: "absolute",
    bottom: -30,
    right: -30,
    zIndex: -1,
  },
  cornerDecoTop: {
    position: "absolute",
    top: -10,
    left: -10,
    zIndex: -1,
  },
});
