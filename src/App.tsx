import { BrowserRouter, Routes, Route } from "react-router-dom";
import Layout from "./components/Layout";
import HomePage from "./pages/HomePage";
import SetupPage from "./pages/SetupPage";
import StudyPage from "./pages/StudyPage";
import LearnSetupPage from "./pages/LearnSetupPage";
import LearnPage from "./pages/LearnPage";
import SettingsPage from "./pages/SettingsPage";
import AboutPage from "./pages/AboutPage";
import DatasetCreatePage from "./pages/DatasetCreatePage";
import DatasetEditPage from "./pages/DatasetEditPage";
import ItemEditPage from "./pages/ItemEditPage";
import DialogueListPage from "./pages/DialogueListPage";
import DialoguePage from "./pages/DialoguePage";
import ListeningSessionPage from "./pages/ListeningSessionPage";
import VerbConjugationPage from "./pages/VerbConjugationPage";
import PDFStudyPage from "./pages/PDFStudyPage";
import ShadowingListPage from "./pages/ShadowingListPage";
import ShadowingPage from "./pages/ShadowingPage";
import GrammarQuizPage from "./pages/GrammarQuizPage";
import JapanMapPage from "./pages/JapanMapPage";
import PrefectureDetailPage from "./pages/PrefectureDetailPage";
import SpotDetailPage from "./pages/SpotDetailPage";
import SengokuHeroPage from "./pages/SengokuHeroPage";
import SengokuTimelinePage from "./pages/SengokuTimelinePage";
import GrammarLessonPage from "./pages/GrammarLessonPage";
import NewsReaderPage from "./pages/NewsReaderPage";
import DailyPracticePage from "./pages/DailyPracticePage";
import PhraseSearchPage from "./pages/PhraseSearchPage";
import QuickQuizPage from "./pages/QuickQuizPage";
import JlptPracticePage from "./pages/JlptPracticePage";
import AiChatPage from "./pages/AiChatPage";
import SpeakingPracticePage from "./pages/SpeakingPracticePage";
import DuoSessionPage from "./pages/DuoSessionPage";
import DuoSprintPage from "./pages/DuoSprintPage";
import DuoBrowsePage from "./pages/DuoBrowsePage";
import GermanComingSoonPage from "./pages/GermanComingSoonPage";
import GermanVocabPage from "./pages/GermanVocabPage";
import GermanGenderPage from "./pages/GermanGenderPage";
import GermanGrammarPage from "./pages/GermanGrammarPage";
import GermanVerbsPage from "./pages/GermanVerbsPage";
import GermanCasesPage from "./pages/GermanCasesPage";
import GermanDialoguePage from "./pages/GermanDialoguePage";
import GermanListeningPage from "./pages/GermanListeningPage";
import GermanGrammarQuizPage from "./pages/GermanGrammarQuizPage";
import GermanGoethePage from "./pages/GermanGoethePage";
import GermanTravelPage from "./pages/GermanTravelPage";
import GermanTablesPage from "./pages/GermanTablesPage";
import GoetheRunPage from "./pages/GoetheRunPage";
import GoetheWritingPage from "./pages/GoetheWritingPage";
import GoetheSpeakingPage from "./pages/GoetheSpeakingPage";
import DrillHomePage from "./pages/DrillHomePage";
import ScenePhrasesPage from "./pages/ScenePhrasesPage";
import StarredSentencesPage from "./pages/StarredSentencesPage";
import DramaPage from "./pages/DramaPage";
import GymListeningPage from "./pages/GymListeningPage";
import KanaPage from "./pages/KanaPage";
import NotesPage from "./pages/NotesPage";
import DrillSessionPage from "./pages/DrillSessionPage";

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Layout>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/study/:datasetId" element={<SetupPage />} />
          <Route path="/study/:datasetId/session" element={<StudyPage />} />
          <Route path="/learn/:datasetId" element={<LearnSetupPage />} />
          <Route path="/learn/:datasetId/session" element={<LearnPage />} />
          <Route path="/manage/new" element={<DatasetCreatePage />} />
          <Route path="/manage/:datasetId" element={<DatasetEditPage />} />
          <Route path="/manage/:datasetId/item" element={<ItemEditPage />} />
          <Route path="/manage/:datasetId/item/:itemId" element={<ItemEditPage />} />
          <Route path="/dialogue/:level" element={<DialogueListPage />} />
          <Route path="/dialogue/:level/:dialogueId" element={<DialoguePage />} />
          <Route path="/listening/:level" element={<ListeningSessionPage />} />
          <Route path="/verb-conjugation" element={<VerbConjugationPage />} />
          <Route path="/pdf-study" element={<PDFStudyPage />} />
          <Route path="/shadowing/youtube" element={<ShadowingPage />} />
          <Route path="/shadowing/:level" element={<ShadowingListPage />} />
          <Route path="/shadowing/:level/:articleId" element={<ShadowingPage />} />
          <Route path="/daily-practice" element={<DailyPracticePage />} />
          <Route path="/phrase-search" element={<PhraseSearchPage />} />
          <Route path="/quick-quiz" element={<QuickQuizPage />} />
          <Route path="/kana" element={<KanaPage />} />
          <Route path="/notes" element={<NotesPage />} />
          <Route path="/drill" element={<DrillHomePage />} />
          <Route path="/scenes" element={<ScenePhrasesPage />} />
          <Route path="/drama" element={<DramaPage />} />
          <Route path="/drama/:clipId" element={<DramaPage />} />
          <Route path="/gym" element={<GymListeningPage />} />
          <Route path="/stars" element={<StarredSentencesPage />} />
          <Route path="/drill/session" element={<DrillSessionPage />} />
          <Route path="/speaking" element={<SpeakingPracticePage />} />
          <Route path="/duo/session/:mode" element={<DuoSessionPage />} />
          <Route path="/duo/sprint" element={<DuoSprintPage />} />
          <Route path="/duo/learn/:what" element={<DuoBrowsePage />} />
          <Route path="/speaking/chat/:scenarioId" element={<AiChatPage />} />
          <Route path="/speaking/:scenarioId" element={<SpeakingPracticePage />} />
          <Route path="/jlpt" element={<JlptPracticePage />} />
          <Route path="/jlpt/:level" element={<JlptPracticePage />} />
          <Route path="/jlpt/:level/:section" element={<JlptPracticePage />} />
          <Route path="/grammar/:level" element={<GrammarQuizPage />} />
          <Route path="/grammar-lessons/:level" element={<GrammarLessonPage />} />
          <Route path="/news-reader/:level/:articleId" element={<NewsReaderPage />} />
          <Route path="/japan-travel" element={<JapanMapPage />} />
          <Route path="/japan-travel/:prefectureId" element={<PrefectureDetailPage />} />
          <Route path="/japan-travel/:prefectureId/spot/:spotIndex" element={<SpotDetailPage />} />
          <Route path="/japan-travel/:prefectureId/sengoku" element={<SengokuHeroPage />} />
          <Route path="/sengoku-timeline" element={<SengokuTimelinePage />} />
          <Route path="/de/vocab/:level" element={<GermanVocabPage />} />
          <Route path="/de/gender" element={<GermanGenderPage />} />
          <Route path="/de/verbs" element={<GermanVerbsPage />} />
          <Route path="/de/cases" element={<GermanCasesPage />} />
          <Route path="/de/dialogue/:level" element={<GermanDialoguePage />} />
          <Route path="/de/dialogue/:level/:dialogueId" element={<GermanDialoguePage />} />
          <Route path="/de/goethe" element={<GermanGoethePage />} />
          <Route path="/de/goethe/run" element={<GoetheRunPage />} />
          <Route path="/de/goethe/write/:taskId" element={<GoetheWritingPage />} />
          <Route path="/de/goethe/speak/:taskId" element={<GoetheSpeakingPage />} />
          <Route path="/de/tables" element={<GermanTablesPage />} />
          <Route path="/de/travel" element={<GermanTravelPage />} />
          <Route path="/de/grammar-quiz/:level" element={<GermanGrammarQuizPage />} />
          <Route path="/de/listening/:level" element={<GermanListeningPage />} />
          <Route path="/de/grammar-lessons/:level" element={<GermanGrammarPage />} />
          <Route path="/de/:section" element={<GermanComingSoonPage />} />
          <Route path="/de/:section/:level" element={<GermanComingSoonPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/about" element={<AboutPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}
