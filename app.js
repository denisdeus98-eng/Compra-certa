
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyA0kwf7k6dKbyKyUVy4aDJFZs6GN2dG8nw",
  authDomain: "compra-certa-d1c17.firebaseapp.com",
  projectId: "compra-certa-d1c17",
  storageBucket: "compra-certa-d1c17.firebasestorage.app",
  messagingSenderId: "465302955054",
  appId: "1:465302955054:web:d5465960431d149b23abbf"
};

const firebaseApp = initializeApp(firebaseConfig);
const auth = getAuth(firebaseApp);
const db = getFirestore(firebaseApp);
const provider = new GoogleAuthProvider();

const VERSION = 2;
const GUEST_KEY = "compra-certa-guest-v2";
const USER_KEY = "compra-certa-user-v2-";

let data = { lists: [] };
let current = null;
let filter = "Todos";
let signedUser = null;
let cloudReady = false;
let saveQueue = Promise.resolve();

const $ = id => document.getElementById(id);

function storageKey(uid = null) {
  return uid ? USER_KEY + uid : GUEST_KEY;
}

function load(uid = null) {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey(uid)));
    return saved && Array.isArray(saved.lists)
      ? saved
      : { lists: [] };
  } catch {
    return { lists: [] };
  }
}

function save() {
  const uid = signedUser ? signedUser.uid : null;
  const snapshot = JSON.parse(JSON.stringify(data));

  localStorage.setItem(
    storageKey(uid),
    JSON.stringify(snapshot)
  );

  if (uid && cloudReady) {
    saveQueue = saveQueue.then(async () => {
      await setDoc(
        doc(db, "usuarios", uid),
        {
          dataVersion: VERSION,
          lists: snapshot.lists,
          updatedAt: serverTimestamp()
        },
        { merge: true }
      );

      if (signedUser && signedUser.uid === uid) {
        setSync("Sincronizado com sua conta Google.");
      }
    }).catch(error => {
      console.error(error);
      if (signedUser && signedUser.uid === uid) {
        setSync("Erro ao sincronizar. Verifique sua internet.");
      }
    });
  }
}

function id() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function money(n) {
  return Number(n || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL"
  });
}

function toast(message) {
  $("toast").textContent = message;
  $("toast").classList.add("show");

  setTimeout(() => {
    $("toast").classList.remove("show");
  }, 2100);
}

function setSync(message) {
  $("syncMessage").textContent = message;
}

function activeList() {
  return data.lists.find(x => x.id === current);
}

function showHome() {
  current = null;
  $("homeView").classList.remove("hidden");
  $("detailView").classList.add("hidden");
  $("navHome").classList.add("active");
  renderLists();
}

function showDetail(list) {
  current = list.id;
  filter = "Todos";

  $("homeView").classList.add("hidden");
  $("detailView").classList.remove("hidden");
  $("navHome").classList.remove("active");

  renderDetail();
}

function renderLists() {
  const el = $("lists");
  el.innerHTML = "";

  $("emptyLists").classList.toggle(
    "hidden",
    data.lists.length > 0
  );

  data.lists.forEach(l => {
    let done = l.items.filter(x => x.done).length;
    let total = l.items.reduce(
      (s, x) => s + x.qty * x.price,
      0
    );

    let card = document.createElement("button");
    card.className = "list-card";
    card.style.textAlign = "left";

    card.innerHTML = `
      <span class="list-symbol">🛒</span>
      <span class="list-info">
        <strong></strong>
        <small>${done}/${l.items.length} itens concluídos</small>
      </span>
      <span class="list-cost">${money(total)}</span>
    `;

    card.querySelector("strong").textContent = l.name;
    card.onclick = () => showDetail(l);

    el.append(card);
  });
}

function renderDetail() {
  let l = activeList();

  if (!l) return showHome();

  $("listTitle").textContent = l.name;

  let done = l.items.filter(x => x.done).length;
  let total = l.items.reduce(
    (s, x) => s + x.qty * x.price,
    0
  );

  $("progressText").textContent =
    `${done}/${l.items.length} itens`;

  $("progressBar").style.width =
    (l.items.length
      ? done / l.items.length * 100
      : 0) + "%";

  $("totalValue").textContent = money(total);

  const cats = [
    "Todos",
    ...new Set(l.items.map(x => x.category))
  ];

  $("filters").innerHTML = "";

  cats.forEach(c => {
    let b = document.createElement("button");

    b.className =
      "filter" + (filter === c ? " active" : "");

    b.textContent = c;

    b.onclick = () => {
      filter = c;
      renderDetail();
    };

    $("filters").append(b);
  });

  const list = $("products");
  list.innerHTML = "";

  l.items
    .filter(p => filter === "Todos" || p.category === filter)
    .forEach(p => {
      let row = document.createElement("div");

      row.className =
        "product" + (p.done ? " done" : "");

      let cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = p.done;
      cb.setAttribute("aria-label", "Marcar " + p.name);

      cb.onchange = () => {
        p.done = cb.checked;
        save();
        renderDetail();
      };

      let info = document.createElement("div");
      info.className = "product-info";

      let title = document.createElement("strong");
      title.textContent = p.name;

      let sub = document.createElement("small");
      sub.textContent =
        `${p.qty} ${p.unit} · ${p.category}`;

      info.append(title, sub);

      let price = document.createElement("span");
      price.className = "product-price";
      price.textContent =
        p.price ? money(p.qty * p.price) : "";

      let del = document.createElement("button");
      del.className = "remove";
      del.textContent = "×";
      del.setAttribute("aria-label", "Excluir " + p.name);

      del.onclick = () => {
        l.items = l.items.filter(x => x.id !== p.id);
        save();
        renderDetail();
      };

      row.append(cb, info, price, del);
      list.append(row);
    });

  if (!list.children.length) {
    let p = document.createElement("p");
    p.style.color = "var(--muted)";
    p.textContent = "Nenhum produto nesta categoria.";
    list.append(p);
  }
}

function newList() {
  let name = prompt(
    "Qual será o nome da lista?",
    "Compras da semana"
  );

  if (!name || !name.trim()) return;

  let l = {
    id: id(),
    name: name.trim(),
    items: []
  };

  data.lists.unshift(l);

  save();
  showDetail(l);
}

$("newList").onclick = newList;
$("emptyNew").onclick = newList;
$("navNew").onclick = newList;
$("navHome").onclick = showHome;
$("backHome").onclick = showHome;

$("productForm").onsubmit = e => {
  e.preventDefault();

  let l = activeList();
  if (!l) return;

  let name = $("productName").value.trim();
  let qty = Number($("productQty").value);
  let price = Number($("productPrice").value || 0);

  if (!name || qty <= 0 || price < 0) return;

  l.items.push({
    id: id(),
    name,
    qty,
    unit: $("productUnit").value,
    category: $("productCategory").value,
    price,
    done: false
  });

  save();

  $("productForm").reset();
  $("productQty").value = 1;

  renderDetail();
  toast("Produto adicionado!");
};

$("renameList").onclick = () => {
  let l = activeList();
  if (!l) return;

  let n = prompt("Novo nome da lista:", l.name);

  if (n && n.trim()) {
    l.name = n.trim();
    save();
    renderDetail();
  }
};

$("deleteList").onclick = () => {
  let l = activeList();
  if (!l) return;

  if (confirm(`Excluir a lista "${l.name}"?`)) {
    data.lists = data.lists.filter(x => x.id !== l.id);
    save();
    showHome();
  }
};

$("clearChecks").onclick = () => {
  let l = activeList();
  if (!l) return;

  l.items.forEach(p => p.done = false);

  save();
  renderDetail();
  toast("Marcações reiniciadas");
};

$("shareList").onclick = async () => {
  let l = activeList();
  if (!l) return;

  let text =
    l.name + "\n\n" +
    l.items.map(p =>
      `${p.done ? "[x]" : "[ ]"} ${p.name} — ${p.qty} ${p.unit}`
    ).join("\n");

  if (navigator.share) {
    try {
      await navigator.share({
        title: "Compra Certa",
        text
      });
    } catch {}
  } else {
    await navigator.clipboard.writeText(text);
    toast("Lista copiada para compartilhar");
  }
};

$("shareApp").onclick = async () => {
  if (navigator.share) {
    try {
      await navigator.share({
        title: "Compra Certa",
        text: "Organize suas compras com o Compra Certa.",
        url: location.href
      });
    } catch {}
  } else {
    toast("Compartilhe o endereço deste aplicativo");
  }
};

$("navHistory").onclick = () => {
  toast("Seu histórico aparece nas listas salvas.");
};

$("googleLogin").onclick = async () => {
  toast("Conectando com Google...");

  try {
    await signInWithPopup(auth, provider);
  } catch (error) {
    console.error(error);
    toast("Não foi possível entrar. Tente novamente.");
  }
};

$("logout").onclick = async () => {
  try {
    await signOut(auth);
  } catch (error) {
    console.error(error);
    toast("Não foi possível sair da conta.");
  }
};

onAuthStateChanged(auth, async user => {
  cloudReady = false;
  current = null;
  signedUser = user;

  $("googleLogin").classList.toggle("hidden", !!user);
  $("logout").classList.toggle("hidden", !user);

  $("homeView").classList.remove("hidden");
  $("detailView").classList.add("hidden");

  if (!user) {
    data = load(null);

    $("accountMessage").textContent =
      "Entre com Google para salvar suas listas na nuvem.";

    setSync("Suas listas de visitante ficam salvas neste aparelho.");

    renderLists();
    return;
  }

  $("accountMessage").textContent =
    "Conectado: " + (user.displayName || user.email);

  setSync("Carregando listas da sua conta...");

  // Cada usuário possui seu próprio documento e armazenamento local.
  // Dados antigos de teste serão reiniciados uma única vez.

  try {
    const ref = doc(db, "usuarios", user.uid);
    const snap = await getDoc(ref);

    if (signedUser?.uid !== user.uid) return;

    if (
      snap.exists() &&
      snap.data().dataVersion === VERSION &&
      Array.isArray(snap.data().lists)
    ) {
      data = { lists: snap.data().lists };
    } else {
      data = { lists: [] };

      await setDoc(ref, {
        dataVersion: VERSION,
        lists: [],
        updatedAt: serverTimestamp()
      }, { merge: true });
    }

    if (signedUser?.uid !== user.uid) return;

    localStorage.setItem(
      storageKey(user.uid),
      JSON.stringify(data)
    );

    cloudReady = true;

    setSync("Conta sincronizada. Suas listas estão protegidas nesta conta.");

    renderLists();

  } catch (error) {
    console.error(error);

    if (signedUser?.uid !== user.uid) return;

    data = load(user.uid);

    setSync(
      "Não foi possível carregar a nuvem. Verifique sua internet."
    );

    renderLists();
  }
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("./sw.js")
      .catch(error => console.error(error));
  });
}

data = load(null);
renderLists();
