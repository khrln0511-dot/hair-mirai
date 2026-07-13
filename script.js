// Firebase-ийн шаардлагатай функцуудыг CDN-ээс импортлох
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getDatabase, ref, set, onValue } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js";

// Таны үүсгэсэн Firebase холболтын код
const firebaseConfig = {
  apiKey: "AIzaSyDQeBR4mE5bj_NMcqdvmgKWeJ-QVJwB754",
  authDomain: "hair-mirai.firebaseapp.com",
  projectId: "hair-mirai",
  storageBucket: "hair-mirai.firebasestorage.app",
  messagingSenderId: "195772994227",
  appId: "1:195772994227:web:634b547a163910605e56c6",
  measurementId: "G-XCGVMKYP20",
  databaseURL: "https://hair-mirai-default-rtdb.firebaseio.com" // Таны Realtime Database-ийн үндсэн хаяг
};

// Firebase-ийг эхлүүлэх
const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

// Үндсэн суурь бүтэн цагууд
const defaultHours = ["10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00", "18:00"];

let staffList = [];
let allStaffReservations = {};
let currentStaff = "";

// Шинэ үсчинд зориулж хоосон хуваарь үүсгэх функц
function createDefaultSchedule() {
    return defaultHours.map(hour => ({
        time: hour,
        customer: "-",
        service: "-",
        status: "空き"
    }));
}

// Firebase-оос өгөгдлийг бодит хугацаанд (Realtime) унших
const dbRef = ref(db, 'hair_mirai');
onValue(dbRef, (snapshot) => {
    const data = snapshot.val();
    if (data) {
        staffList = data.staff_list || [];
        allStaffReservations = data.all_staff || {};
        
        if (staffList.length > 0 && !currentStaff) {
            currentStaff = staffList[0];
        }
    } else {
        // Хэрэв өгөгдлийн сан анх удаагаа бүрэн хоосон байвал суурь өгөгдлийг үүсгэх
        staffList = ["スタイリストA", "スタイリストB"];
        staffList.forEach(staff => {
            allStaffReservations[staff] = createDefaultSchedule();
        });
        currentStaff = staffList[0];
        saveToFirebase();
    }
    
    updateStaffDropdown();
    renderTable();
});

// Өгөгдлийг Firebase руу хадгалах функц
function saveToFirebase() {
    set(ref(db, 'hair_mirai'), {
        staff_list: staffList,
        all_staff: allStaffReservations
    });
}

// Үсчдийн select цэсийг шинэчлэх
function updateStaffDropdown() {
    const select = document.getElementById("currentStaff");
    if (!select) return;
    select.innerHTML = "";
    
    staffList.forEach(staff => {
        const option = document.createElement("option");
        option.value = staff;
        option.innerText = staff;
        if (staff === currentStaff) {
            option.selected = true;
        }
        select.appendChild(option);
    });
}

// Шインэ үсчин нэмэх
window.addNewStaff = function() {
    const input = document.getElementById("newStaffName");
    const newName = input.value.trim();
    
    if (!newName) {
        alert("スタイリスト名を入力してください / Үсчний нэрийг оруулна уу.");
        return;
    }
    
    if (staffList.includes(newName)) {
        alert("このスタイリストはすでに存在します / Энэ үсчин аль хэдийн байна.");
        return;
    }
    
    staffList.push(newName);
    allStaffReservations[newName] = createDefaultSchedule();
    currentStaff = newName;
    
    saveToFirebase();
    input.value = "";
}

// Одоо байгаа үсчнийг хасах
window.deleteCurrentStaff = function() {
    if (staffList.length <= 1) {
        alert("最低1人のスタイリストが必要です / Хамгийн багадаа 1 үсчин үлдэх ёстой.");
        return;
    }
    
    if (confirm(`${currentStaff} を削除しますか？`)) {
        delete allStaffReservations[currentStaff];
        staffList = staffList.filter(staff => staff !== currentStaff);
        currentStaff = staffList[0];
        
        saveToFirebase();
    }
}

// Үсчин солигдох үед
window.changeStaff = function() {
    currentStaff = document.getElementById("currentStaff").value;
    renderTable();
}

// Хүснэгтийг зурах функц
function renderTable() {
    const tableBody = document.getElementById("tableBody");
    const displayName = document.getElementById("displayName");
    
    if (!tableBody) return;
    tableBody.innerHTML = ""; 
    
    if (!currentStaff) {
        if (displayName) displayName.innerText = "スタイリストを選択してください";
        return;
    }
    
    if (displayName) {
        displayName.innerText = `📅 ${currentStaff} のスケジュール (Хуваарь)`;
    }

    let currentSchedule = allStaffReservations[currentStaff] || [];
    
    // Хэрэв объект хэлбэрээр ирвэл массив руу хөрвүүлэх
    if (!Array.isArray(currentSchedule)) {
        currentSchedule = Object.values(currentSchedule);
    }

    currentSchedule.sort((a, b) => a.time.localeCompare(b.time));

    currentSchedule.forEach((res, index) => {
        const tr = document.createElement("tr");
        const statusClass = res.status === "満席" ? "busy" : "free";
        
        const actionButton = res.status === "空き" 
            ? `<button onclick="bookThisTime(${index})" style="background-color: #28a745; color: white; border: none; padding: 5px 10px; cursor: pointer; border-radius: 4px;">予約</button>`
            : `<button onclick="clearReservation(${index})">削除</button>`;

        tr.innerHTML = `
            <td>${res.time}</td>
            <td>${res.customer}</td>
            <td>${res.service}</td>
            <td class="${statusClass}">${res.status}</td>
            <td>${actionButton}</td>
        `;
        tableBody.appendChild(tr);
    });
}

// Мөрөн дээрээс шууд захиалах
window.bookThisTime = function(index) {
    let currentSchedule = allStaffReservations[currentStaff];
    if (!Array.isArray(currentSchedule)) currentSchedule = Object.values(currentSchedule);

    if (currentSchedule[index].status === "満席") return;

    const nameInput = document.getElementById("name");
    const serviceSelect = document.getElementById("service");
    const customerName = nameInput.value.trim();

    if (!customerName) {
        alert("お客様名を入力してください / Үйлчлүүлэгчийн нэрийг оруулна уу.");
        return;
    }

    currentSchedule[index].customer = customerName;
    currentSchedule[index].service = serviceSelect.value;
    currentSchedule[index].status = "満席";

    saveToFirebase();
    nameInput.value = "";
}

// Дээд талын товчлуураар цаг сонгож нэмэх
window.addReservationFromTop = function() {
    let currentSchedule = allStaffReservations[currentStaff];
    if (!Array.isArray(currentSchedule)) currentSchedule = Object.values(currentSchedule);

    const nameInput = document.getElementById("name");
    const serviceSelect = document.getElementById("service");
    const timeInput = document.getElementById("time");

    if (!timeInput.value) {
        alert("時間を сонгоно уу.");
        return;
    }

    const existingIndex = currentSchedule.findIndex(res => res.time === timeInput.value);

    if (existingIndex !== -1 && currentSchedule[existingIndex].status === "満席") {
        alert("この時間はすでに予約されています / Энэ цаг захиалагдсан байна.");
        return;
    }

    const customerName = nameInput.value.trim();
    if (!customerName) {
        alert("お客様名を入力してください / Үйлчлүүлэгчийн нэрийг оруулна уу.");
        return;
    }

    if (existingIndex !== -1) {
        currentSchedule[existingIndex].customer = customerName;
        currentSchedule[existingIndex].service = serviceSelect.value;
        currentSchedule[existingIndex].status = "満席";
    } else {
        currentSchedule.push({
            time: timeInput.value,
            customer: customerName,
            service: serviceSelect.value,
            status: "満席"
        });
    }

    saveToFirebase();
    nameInput.value = "";
    timeInput.value = "";
}

// Захиалга цуцлах
window.clearReservation = function(index) {
    let currentSchedule = allStaffReservations[currentStaff];
    if (!Array.isArray(currentSchedule)) currentSchedule = Object.values(currentSchedule);

    const targetReservation = currentSchedule[index];

    if (defaultHours.includes(targetReservation.time)) {
        currentSchedule[index].customer = "-";
        currentSchedule[index].service = "-";
        currentSchedule[index].status = "空き";
    } else {
        currentSchedule.splice(index, 1);
    }
    
    allStaffReservations[currentStaff] = currentSchedule;
    saveToFirebase();
}