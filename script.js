import { initializeApp } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-app.js";
import {
    getFirestore,
    collection,
    addDoc,
    getDocs,
    query,
    where,
    orderBy
} from "https://www.gstatic.com/firebasejs/9.22.0/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyA11rseaqCmYwk6hFjMYxstoAkhjV73Dfg",
    authDomain: "nermine-emirbeyova.firebaseapp.com",
    projectId: "nermine-emirbeyova",
    storageBucket: "nermine-emirbeyova.firebasestorage.app",
    messagingSenderId: "1059708153114",
    appId: "1:1059708153114:web:c8872a1763db00a52910a3"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);

// Müəllim giriş məlumatları
const ADMIN_CREDENTIALS = {
    username: "nermine",
    password: "123"
};

// Yeni tələbə əlavə etmək
export async function addStudent(name, username, password) {
    try {
        const docRef = await addDoc(collection(db, "students"), {
            name,
            username,
            password,
            role: "student",
            createdAt: new Date()
        });
        alert("Tələbə uğurla bazaya yazıldı!");
        return docRef.id;
    } catch (e) {
        console.error("Xəta baş verdi: ", e);
        alert("Tələbə əlavə edilərkən xəta baş verdi.");
    }
}

// Mətndən sualları oxuyan funksiya (* işarəsi olan variant doğru cavab sayılır)
function parseQuestionsFromText(rawText) {
    const blocks = rawText
        .split(/\n\s*\n/)
        .map(b => b.trim())
        .filter(Boolean);

    const questions = [];

    for (const block of blocks) {
        const lines = block.split("\n").map(l => l.trim()).filter(Boolean);
        if (lines.length < 2) continue;

        const questionText = lines[0];
        const options = [];
        let correctIndex = 0;

        for (let i = 1; i < lines.length; i++) {
            let line = lines[i];
            const isCorrect = line.startsWith("*");
            if (isCorrect) {
                line = line.replace(/^\*\s*/, "").trim();
                correctIndex = options.length;
            }
            options.push(line);
        }

        if (options.length >= 2) {
            questions.push({
                question: questionText,
                options,
                correctIndex
            });
        }
    }

    return questions;
}

// LOGIN SƏHİFƏSİ
const loginForm = document.getElementById("loginForm");
if (loginForm) {
    loginForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const username = document.getElementById("username").value.trim();
        const password = document.getElementById("password").value.trim();

        if (username === ADMIN_CREDENTIALS.username && password === ADMIN_CREDENTIALS.password) {
            localStorage.setItem("role", "admin");
            localStorage.setItem("currentUser", JSON.stringify({ name: "Nərminə Əmirbəyova", username }));
            window.location.href = "admin.html";
            return;
        }

        try {
            const q = query(
                collection(db, "students"),
                where("username", "==", username),
                where("password", "==", password)
            );
            const snapshot = await getDocs(q);

            if (!snapshot.empty) {
                const docData = snapshot.docs[0].data();
                localStorage.setItem("role", "student");
                localStorage.setItem("currentUser", JSON.stringify({
                    id: snapshot.docs[0].id,
                    name: docData.name,
                    username: docData.username
                }));
                window.location.href = "students.html";
            } else {
                alert("İstifadəçi adı və ya parol yanlışdır!");
            }
        } catch (err) {
            console.error("Giriş xətası:", err);
            alert("Baza ilə əlaqədə xəta baş verdi.");
        }
    });
}

// ADMIN SƏHİFƏSİ
const addStudentForm = document.getElementById("addStudentForm");
if (addStudentForm) {
    addStudentForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const name = document.getElementById("studentName").value.trim();
        const username = document.getElementById("username").value.trim();
        const password = document.getElementById("password").value.trim();
        await addStudent(name, username, password);
        addStudentForm.reset();
    });
}

const createQuizForm = document.getElementById("createQuizForm");
if (createQuizForm) {
    createQuizForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const title = document.getElementById("quizTitle").value.trim();
        const duration = parseInt(document.getElementById("quizDuration").value, 10) || 30;
        const rawText = document.getElementById("quizQuestionsRaw").value;

        const questions = parseQuestionsFromText(rawText);
        if (questions.length === 0) {
            alert("Suallar düzgün formatda tapılmadı. Hər sualı boş sətirlə ayırın və doğru cavabın əvvəlinə * qoyun.");
            return;
        }

        try {
            await addDoc(collection(db, "quizzes"), {
                title,
                duration,
                questions,
                createdAt: new Date()
            });
            alert(`Sınaq yaradıldı! (${questions.length} sual, ${duration} dəqiqə)`);
            createQuizForm.reset();
        } catch (err) {
            console.error("Sınaq yazılarkən xəta:", err);
            alert("Sınaq bazaya yazılmadı.");
        }
    });

    loadAdminResults();
}

async function loadAdminResults() {
    const container = document.getElementById("resultsContainer");
    if (!container) return;

    try {
        const snapshot = await getDocs(collection(db, "results"));
        if (snapshot.empty) {
            container.innerHTML = "<p>Hələ ki təhvil verilmiş sınaq nəticəsi yoxdur.</p>";
            return;
        }

        let html = `<table style="width:100%; border-collapse:collapse; margin-top:10px;">
            <thead>
                <tr style="background:#2c3e50; color:#fff; text-align:left;">
                    <th style="padding:10px;">Tələbə</th>
                    <th style="padding:10px;">Sınaq</th>
                    <th style="padding:10px;">Düz / Səhv</th>
                    <th style="padding:10px;">Net / Bal</th>
                </tr>
            </thead>
            <tbody>`;

        snapshot.forEach(doc => {
            const r = doc.data();
            html += `<tr style="border-bottom:1px solid #ddd;">
                <td style="padding:10px;">${r.studentName}</td>
                <td style="padding:10px;">${r.quizTitle}</td>
                <td style="padding:10px;">${r.correct} düz / ${r.wrong} səhv</td>
                <td style="padding:10px;"><strong>${r.net} net</strong> (${r.score} bal)</td>
            </tr>`;
        });

        html += "</tbody></table>";
        container.innerHTML = html;
    } catch (err) {
        console.error("Nəticələr yüklənərkən xəta:", err);
        container.innerHTML = "<p>Nəticələri oxumaq mümkün olmadı.</p>";
    }
}

// TƏLƏBƏ PANELİ
const quizzesListEl = document.getElementById("quizzesList");
if (quizzesListEl) {
    const currentUser = JSON.parse(localStorage.getItem("currentUser"));
    const welcomeEl = document.getElementById("studentWelcome");
    if (currentUser && welcomeEl) {
        welcomeEl.textContent = `Xoş gəlmisiniz, ${currentUser.name}!`;
    }

    let currentQuiz = null;
    let timerInterval = null;
    let isSubmitting = false;

    loadStudentQuizzes();

    async function loadStudentQuizzes() {
        try {
            const snapshot = await getDocs(collection(db, "quizzes"));
            if (snapshot.empty) {
                quizzesListEl.innerHTML = "<p>Hazırda aktiv sınaq yoxdur. Müəllimin sınaqları yükləməsini gözləyin.</p>";
                return;
            }

            quizzesListEl.innerHTML = "";
            snapshot.forEach(docSnap => {
                const quiz = { id: docSnap.id, ...docSnap.data() };
                const card = document.createElement("div");
                card.style.cssText = "border:1px solid #ddd; padding:15px; border-radius:8px; margin-bottom:12px; display:flex; justify-content:space-between; align-items:center; gap:10px;";
                card.innerHTML = `
                    <div>
                        <h3 style="margin-bottom:4px;">${quiz.title}</h3>
                        <small>Sual sayı: ${quiz.questions.length} | Vaxt: ${quiz.duration} dəqiqə</small>
                    </div>
                `;
                const btn = document.createElement("button");
                btn.textContent = "Sınağa Başla";
                btn.addEventListener("click", () => startQuiz(quiz));
                card.appendChild(btn);
                quizzesListEl.appendChild(card);
            });
        } catch (err) {
            console.error("Sınaqlar yüklənərkən xəta:", err);
            quizzesListEl.innerHTML = "<p>Sınaqları yükləmək mümkün olmadı.</p>";
        }
    }

    function startQuiz(quiz) {
        currentQuiz = quiz;
        isSubmitting = false;
        document.getElementById("quizzesSection").style.display = "none";
        document.getElementById("resultSection").style.display = "none";
        document.getElementById("activeQuizSection").style.display = "block";
        document.getElementById("activeQuizTitle").textContent = quiz.title;

        const questionsArea = document.getElementById("questionsArea");
        questionsArea.innerHTML = "";

        quiz.questions.forEach((q, qIdx) => {
            const box = document.createElement("div");
            box.style.cssText = "margin-bottom:20px; padding:15px; border:1px solid #eee; border-radius:8px; background:#fafafa;";

            const title = document.createElement("p");
            title.style.cssText = "font-weight:bold; margin-bottom:10px;";
            title.textContent = q.question;
            box.appendChild(title);

            const storageKey = `quiz_${quiz.id}_q_${qIdx}`;
            const savedAnswer = localStorage.getItem(storageKey);

            q.options.forEach((opt, optIdx) => {
                const label = document.createElement("label");
                label.style.cssText = "display:flex; align-items:center; gap:8px; margin-bottom:8px; cursor:pointer;";

                const radio = document.createElement("input");
                radio.type = "radio";
                radio.name = `question_${qIdx}`;
                radio.value = String(optIdx);
                if (savedAnswer === String(optIdx)) {
                    radio.checked = true;
                }

                radio.addEventListener("change", () => {
                    localStorage.setItem(storageKey, String(optIdx));
                });

                const span = document.createElement("span");
                span.textContent = opt;

                label.appendChild(radio);
                label.appendChild(span);
                box.appendChild(label);
            });

            questionsArea.appendChild(box);
        });

        startCountdown(quiz.duration * 60);
    }

    function startCountdown(totalSeconds) {
        clearInterval(timerInterval);
        const timerEl = document.getElementById("timerDisplay");
        let remaining = totalSeconds;

        const updateText = () => {
            const mins = Math.floor(remaining / 60);
            const secs = remaining % 60;
            timerEl.textContent = `Qalan vaxt: ${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
        };

        updateText();
        timerInterval = setInterval(() => {
            remaining--;
            if (remaining < 0) {
                clearInterval(timerInterval);
                alert("Vaxt bitdi! Sınaq avtomatik təhvil verilir.");
                submitQuizResult();
                return;
            }
            updateText();
        }, 1000);
    }

    const quizForm = document.getElementById("studentQuizForm");
    if (quizForm) {
        quizForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            await submitQuizResult();
        });
    }

    async function submitQuizResult() {
        if (!currentQuiz || isSubmitting) return;
        isSubmitting = true;
        clearInterval(timerInterval);
        document.getElementById("timerDisplay").textContent = "";

        let correct = 0;
        let wrong = 0;

        currentQuiz.questions.forEach((q, qIdx) => {
            const storageKey = `quiz_${currentQuiz.id}_q_${qIdx}`;
            const savedAnswer = localStorage.getItem(storageKey);
            if (savedAnswer !== null) {
                if (parseInt(savedAnswer, 10) === q.correctIndex) {
                    correct++;
                } else {
                    wrong++;
                }
            }
            localStorage.removeItem(storageKey);
        });

        // 4 səhv 1 düzü aparır
        let net = correct - wrong / 4;
        if (net < 0) net = 0;
        const score = ((net / currentQuiz.questions.length) * 100).toFixed(1);

        const resultData = {
            studentName: currentUser ? currentUser.name : "Naməlum Tələbə",
            studentUsername: currentUser ? currentUser.username : "",
            quizId: currentQuiz.id,
            quizTitle: currentQuiz.title,
            correct,
            wrong,
            net: Number(net.toFixed(2)),
            score: Number(score),
            submittedAt: new Date()
        };

        try {
            await addDoc(collection(db, "results"), resultData);
        } catch (err) {
            console.error("Nəticə bazaya yazılarkən xəta:", err);
        }

        document.getElementById("activeQuizSection").style.display = "none";
        document.getElementById("resultSection").style.display = "block";
        document.getElementById("resultSummary").innerHTML = `
            <p><strong>Düzgün cavablar:</strong> ${correct}</p>
            <p><strong>Səhv cavablar:</strong> ${wrong}</p>
            <p><strong>Net (4 səhv = -1 düz):</strong> ${resultData.net}</p>
            <p><strong>Yekun Bal:</strong> ${resultData.score} / 100</p>
        `;
    }

    const backBtn = document.getElementById("backToQuizzesBtn");
    if (backBtn) {
        backBtn.addEventListener("click", () => {
            document.getElementById("resultSection").style.display = "none";
            document.getElementById("quizzesSection").style.display = "block";
            currentQuiz = null;
        });
    }
}
