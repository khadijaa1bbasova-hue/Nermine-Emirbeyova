import { initializeApp } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-app.js";
import {
    getFirestore,
    collection,
    addDoc,
    getDocs,
    query,
    where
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

const ADMIN_CREDENTIALS = {
    username: "nermine",
    password: "123"
};

export async function addStudent(name, username, password) {
    try {
        const docRef = await addDoc(collection(db, "students"), {
            name: name,
            username: username,
            password: password,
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

const loginForm = document.getElementById("loginForm");
if (loginForm) {
    loginForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const username = document.getElementById("username").value.trim();
        const password = document.getElementById("password").value.trim();

        // 1. Müəllim (Admin) yoxlaması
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
            const querySnapshot = await getDocs(q);

            if (!querySnapshot.empty) {
                const studentDoc = querySnapshot.docs[0].data();
                localStorage.setItem("role", "student");
                localStorage.setItem("currentUser", JSON.stringify({
                    id: querySnapshot.docs[0].id,
                    name: studentDoc.name,
                    username: studentDoc.username
                }));
                window.location.href = "students.html";
            } else {
                alert("İstifadəçi adı və ya parol yanlışdır!");
            }
        } catch (err) {
            console.error("Giriş xətası:", err);
            alert("Baza ilə əlaqədə problem yarandı.");
        }
    });
}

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
