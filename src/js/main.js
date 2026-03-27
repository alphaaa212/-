document.addEventListener("DOMContentLoaded", () => {
  const fieldList = document.getElementById("field-list");
  const btnAdd = document.getElementById("btn-add");
  const btnCalc = document.getElementById("btn-calc");
  const totalKcalDisplay = document.getElementById("total-kcal");

  let fieldCount = 0;
  let uniqueIdCounter = 0; // labelとinputを紐付けるための一意なID用

  // カテゴリのoption要素群を生成
  const createCategoryOptions = (selectElement) => {
    const defaultOption = document.createElement("option");
    defaultOption.value = "";
    defaultOption.textContent = "カテゴリを選択";
    selectElement.appendChild(defaultOption);

    for (const category in AppConfig.menuData) {
      const option = document.createElement("option");
      option.value = category;
      option.textContent = category;
      selectElement.appendChild(option);
    }
  };

  // 新規フィールドの生成
  const createField = () => {
    if (fieldCount >= AppConfig.maxFields) return;

    uniqueIdCounter++;
    const currentId = uniqueIdCounter;

    const fieldEl = document.createElement("div");
    fieldEl.className = "menu-field";
    fieldEl.id = `field-wrapper-${currentId}`;

    // labelのfor属性と各input/selectのidを紐付け、適切なマークアップを構成
    fieldEl.innerHTML = `
      <div class="field-row">
        <div class="input-wrapper" style="flex: 1;">
          <label for="cat-${currentId}">カテゴリ</label>
          <select id="cat-${currentId}" class="category-select"></select>
        </div>
      </div>
      <div class="field-row">
        <div class="input-wrapper" style="flex: 1;">
          <label for="menu-${currentId}">メニュー</label>
          <select id="menu-${currentId}" class="menu-select" disabled>
            <option value="">先にカテゴリを選択</option>
          </select>
        </div>
        <div class="input-wrapper qty-wrapper">
          <label for="qty-${currentId}">個数</label>
          <input type="number" id="qty-${currentId}" class="qty-input" min="1" value="1">
        </div>
      </div>
      <div class="field-footer">
        <button type="button" class="btn-delete" aria-label="このフィールドを削除">削除</button>
        <div class="subtotal-area">
          <span class="subtotal-label">小計: </span>
          <span class="subtotal" data-kcal="0">0 kcal</span>
        </div>
      </div>
    `;

    // 要素の取得
    const categorySelect = fieldEl.querySelector(".category-select");
    const menuSelect = fieldEl.querySelector(".menu-select");
    const qtyInput = fieldEl.querySelector(".qty-input");
    const deleteBtn = fieldEl.querySelector(".btn-delete");

    // 初期オプションのセット
    createCategoryOptions(categorySelect);

    // イベント: カテゴリ変更
    categorySelect.addEventListener("change", (e) => {
      const selectedCategory = e.target.value;
      menuSelect.innerHTML = ""; // リセット

      if (
        selectedCategory &&
        AppConfig.menuData[selectedCategory] &&
        AppConfig.menuData[selectedCategory].length > 0
      ) {
        const defaultMenuOption = document.createElement("option");
        defaultMenuOption.value = "";
        defaultMenuOption.textContent = "メニューを選択";
        menuSelect.appendChild(defaultMenuOption);

        AppConfig.menuData[selectedCategory].forEach((item) => {
          const option = document.createElement("option");
          option.value = item.id;
          option.textContent = item.name;
          option.dataset.kcal = item.kcal; // data属性でカロリーを保持
          menuSelect.appendChild(option);
        });
        menuSelect.disabled = false;
      } else {
        const noDataOption = document.createElement("option");
        noDataOption.value = "";
        noDataOption.textContent = selectedCategory
          ? "データがありません"
          : "先にカテゴリを選択";
        menuSelect.appendChild(noDataOption);
        menuSelect.disabled = true;
      }
      updateSubtotal(fieldEl);
    });

    // イベント: メニュー・個数変更時に小計更新
    menuSelect.addEventListener("change", () => updateSubtotal(fieldEl));
    qtyInput.addEventListener("input", () => {
      if (qtyInput.value === "" || qtyInput.value < 1) return; // 一時的な空入力は許容
      updateSubtotal(fieldEl);
    });
    qtyInput.addEventListener("blur", () => {
      if (qtyInput.value < 1) qtyInput.value = 1; // フォーカスが外れた時に補正
      updateSubtotal(fieldEl);
    });

    // イベント: 削除
    deleteBtn.addEventListener("click", () => {
      fieldEl.style.opacity = "0";
      setTimeout(() => {
        fieldEl.remove();
        fieldCount--;
        updateAddButtonState();
      }, 200); // 簡単なフェードアウト処理
    });

    fieldList.appendChild(fieldEl);
    fieldCount++;
    updateAddButtonState();
  };

  // 小計更新ロジック
  const updateSubtotal = (fieldEl) => {
    const menuSelect = fieldEl.querySelector(".menu-select");
    const qtyInput = fieldEl.querySelector(".qty-input");
    const subtotalSpan = fieldEl.querySelector(".subtotal");

    // 選択されたoptionからカロリーを取得（未選択時は0）
    const selectedOption = menuSelect.options[menuSelect.selectedIndex];
    const kcal =
      selectedOption && selectedOption.dataset.kcal
        ? parseInt(selectedOption.dataset.kcal, 10)
        : 0;
    const qty = parseInt(qtyInput.value, 10) || 1;

    const subtotal = kcal * qty;
    subtotalSpan.textContent = `${subtotal} kcal`;
    subtotalSpan.dataset.kcal = subtotal;
  };

  // ボタン状態管理
  const updateAddButtonState = () => {
    btnAdd.disabled = fieldCount >= AppConfig.maxFields;
    btnAdd.textContent = btnAdd.disabled
      ? "追加上限に達しました"
      : "＋ メニューを追加する";
  };

  // 全体合計計算ロジック
  const calculateTotal = () => {
    const subtotals = document.querySelectorAll(".subtotal");
    let total = 0;

    subtotals.forEach((span) => {
      total += parseInt(span.dataset.kcal, 10) || 0;
    });

    totalKcalDisplay.textContent = `${total} kcal`;

    // 数値のハイライト（クラスの付け替えでCSS側で制御することも可能ですが、今回は直接スタイルを変更）
    if (total === 0) {
      totalKcalDisplay.style.color = "inherit";
    } else if (total <= 800) {
      totalKcalDisplay.style.color = "var(--color-primary)";
    } else if (total <= 1500) {
      totalKcalDisplay.style.color = "#F39C12"; // 警告色
    } else {
      totalKcalDisplay.style.color = "var(--color-accent)"; // 危険色
    }
  };

  // 初期化処理
  for (let i = 0; i < AppConfig.initialFields; i++) {
    createField();
  }

  // グローバルイベント登録
  btnAdd.addEventListener("click", createField);
  btnCalc.addEventListener("click", calculateTotal);
});
