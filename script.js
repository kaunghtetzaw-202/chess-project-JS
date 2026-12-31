import {
  getLegalMoves,
  getGameStatus,
  updateGameStateAfterMove,
} from "./gameRules.js";

const chessboard = document.querySelector(".chessboard");
const boardLetters = ["a", "b", "c", "d", "e", "f", "g", "h"];

// default pieces
const startingPieces = {
  a8: "bR", b8: "bN", c8: "bB", d8: "bQ", e8: "bK", f8: "bB", g8: "bN", h8: "bR",
  a7: "bP", b7: "bP", c7: "bP", d7: "bP", e7: "bP", f7: "bP", g7: "bP", h7: "bP",
  a2: "wP", b2: "wP", c2: "wP", d2: "wP", e2: "wP", f2: "wP", g2: "wP", h2: "wP",
  a1: "wR", b1: "wN", c1: "wB", d1: "wQ", e1: "wK", f1: "wB", g1: "wN", h1: "wR",
};

//take the game state
let boardState = { ...startingPieces };
let currentTurn = "w";

const gameState = {
  castlingRights: { wK: true, wQ: true, bK: true, bQ: true },
  enPassantTarget: null,
  gameOver: false,
};

let selectedSquare = null;
let pendingPromotion = null;
let wasDragged = false;
let draggedPiece = null;
let sourceSquare = null;
let isDragging = false;
let startX = 0;
let startY = 0;
let pieceWidth = 0;
let pieceHeight = 0;

//result display
const resultOverlay = document.getElementById("result-overlay");
const resultTitle = document.getElementById("result-title");
const resultMessage = document.getElementById("result-message");
const playAgainButton = document.getElementById("play-again");

// board creation
function createBoard() {
  chessboard.innerHTML = "";

  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const square = document.createElement("div");
      //alternating colored squares
      square.classList.add("square", (row + col) % 2 === 0 ? "light" : "dark");

      const boardLetter = boardLetters[col];
      const boardNumber = 8 - row;
      const boardPosition = boardLetter + boardNumber;

      square.dataset.position = boardPosition;
      square.id = boardPosition;

      if (row === 7) {
        square.dataset.file = boardLetter;
        square.classList.add("file-label");
      }

      if (col === 0) {
        square.dataset.rank = boardNumber;
        square.classList.add("rank-label");
      }

      chessboard.appendChild(square);
    }
  }
}

// adding chess pieces
function startingPosition() {
  for (const position in boardState) {
    const pieceName = boardState[position];
    const square = document.getElementById(position);
    const pieceImg = document.createElement("img");

    pieceImg.draggable = false;
    pieceImg.src = "./pieces/" + pieceName + ".png";
    pieceImg.alt = pieceName;
    pieceImg.classList.add("piece");
    square.appendChild(pieceImg);
  }
}

// can move 
function getPossibleMoves(sourcePosition) {
  return getLegalMoves(boardState, sourcePosition, gameState);
}

// move dots remove when deselect
function clearMoveIndicators() {
  document.querySelectorAll(".possible-move, .possible-capture").forEach((square) => {
    square.classList.remove("possible-move", "possible-capture");
  });
}

// move dots
function showMoveIndicators(sourcePosition) {
  clearMoveIndicators();

  for (const position of getPossibleMoves(sourcePosition)) {
    const square = document.getElementById(position);
    if (!square) continue;
    square.classList.add(boardState[position] ? "possible-capture" : "possible-move");
  }
}

// click and highlifht
function selectPiece(square) {
  deselectPiece();
  selectedSquare = square;
  square.classList.add("selected");
  showMoveIndicators(square.id);
}

// deselect the highlight
function deselectPiece() {
  if (selectedSquare) {
    selectedSquare.classList.remove("selected");
    selectedSquare = null;
  }
  clearMoveIndicators();
}

// to show the last move
function highlightLastMove(source, destination) {
  document.querySelectorAll(".last-move").forEach((square) => {
    square.classList.remove("last-move");
  });
  source.classList.add("last-move");
  destination.classList.add("last-move");
}

//result
function showGameResult(result) {
  gameState.gameOver = true;
  deselectPiece();

  if (result.isCheckmate) {
    const winner = result.winner === "w" ? "white" : "black";
    resultTitle.textContent = winner + " wins!";
    resultMessage.textContent = "by checkmate";

    const winnerStatus = result.winner === "w"
      ? document.getElementById("white-status")
      : document.getElementById("black-status");
    const loserStatus = result.winner === "w"
      ? document.getElementById("black-status")
      : document.getElementById("white-status");

    winnerStatus.textContent = "winner!";
    loserStatus.textContent = "checkmate";
  } else {
    resultTitle.textContent = "it's a draw!";
    resultMessage.textContent = "by stalemate";
    document.getElementById("white-status").textContent = "draw";
    document.getElementById("black-status").textContent = "draw";
  }

  resultOverlay.hidden = false;
}

// status
function updateGameStatus() {
  const result = getGameStatus(boardState, currentTurn, gameState);

  if (result.isCheckmate || result.isStalemate) {
    showGameResult(result);
    return;
  }

  const blackStatus = document.getElementById("black-status");
  const whiteStatus = document.getElementById("white-status");

  if (result.isCheck) {
    if (currentTurn === "w") whiteStatus.textContent = "check!";
    else blackStatus.textContent = "check!";
  }
}

//after moveing a piece
function movePiece(source, destination) {
  if (gameState.gameOver || pendingPromotion) return false;

  const sourcePosition = source.id;
  const destinationPosition = destination.id;
  const movingPiece = boardState[sourcePosition];

  if (!movingPiece || movingPiece[0] !== currentTurn) return false;
  if (sourcePosition === destinationPosition) return false;

  const legalMoves = getLegalMoves(boardState, sourcePosition, gameState);
  if (!legalMoves.includes(destinationPosition)) {
    console.log("illegal move!");
    return false;
  }

  const capturedPiece = boardState[destinationPosition];
  const isEnPassant =
    movingPiece[1] === "P" &&
    destinationPosition === gameState.enPassantTarget &&
    !capturedPiece &&
    sourcePosition[0] !== destinationPosition[0];

  const capturedSquare = isEnPassant
    ? destinationPosition[0] + sourcePosition[1]
    : destinationPosition;
  const actualCapturedPiece = boardState[capturedSquare];

  const isCastling =
    movingPiece[1] === "K" &&
    Math.abs(boardLetters.indexOf(destinationPosition[0]) - boardLetters.indexOf(sourcePosition[0])) === 2;

  updateGameStateAfterMove(
    gameState,
    movingPiece,
    sourcePosition,
    destinationPosition,
    actualCapturedPiece,
  );

  if (isEnPassant) {
    document.getElementById(capturedSquare).querySelector(".piece")?.remove();
    delete boardState[capturedSquare];
  }

  destination.querySelector(".piece")?.remove();
  boardState[destinationPosition] = movingPiece;
  delete boardState[sourcePosition];

  const pieceImage = source.querySelector(".piece");
  destination.appendChild(pieceImage);

  if (isCastling) {
    const rank = sourcePosition[1];
    const rookSourcePosition = destinationPosition[0] === "g" ? "h" + rank : "a" + rank;
    const rookDestinationPosition = destinationPosition[0] === "g" ? "f" + rank : "d" + rank;
    const rookSource = document.getElementById(rookSourcePosition);
    const rookDestination = document.getElementById(rookDestinationPosition);
    const rookImage = rookSource.querySelector(".piece");

    boardState[rookDestinationPosition] = boardState[rookSourcePosition];
    delete boardState[rookSourcePosition];
    rookDestination.appendChild(rookImage);
  }

  highlightLastMove(source, destination);

  const needsPromotion =
    movingPiece[1] === "P" &&
    (destinationPosition[1] === "8" || destinationPosition[1] === "1");

  if (needsPromotion) {
    pendingPromotion = {
      square: destinationPosition,
      color: movingPiece[0],
      pieceImage,
    };

    showPromotionMenu(destination);
    clearMoveIndicators();
    return true;
  }

  finishTurn();
  return true;
}


// pawn promotion
function showPromotionMenu(destinationSquare) {
  document.querySelector(".promotion-menu")?.remove();

  const menu = document.createElement("div");
  menu.classList.add("promotion-menu");
  menu.setAttribute("role", "group");
  menu.setAttribute("aria-label", "choose a promotion piece");

  const squareSize = destinationSquare.offsetWidth;
  const isWhitePromotion = pendingPromotion.color === "w";

  menu.style.width = squareSize + "px";
  menu.style.height = squareSize * 4 + "px";
  menu.style.left = destinationSquare.offsetLeft + "px";
  menu.style.top = (
    destinationSquare.offsetTop + (isWhitePromotion ? 0 : -squareSize * 3)
  ) + "px";

  for (const pieceType of ["Q", "R", "B", "N"]) {
    const pieceCode = pendingPromotion.color + pieceType;
    const option = document.createElement("button");
    const image = document.createElement("img");

    option.type = "button";
    option.classList.add("promotion-option");
    option.setAttribute("aria-label", "promote to " + getPieceName(pieceType));

    image.src = "./pieces/" + pieceCode + ".png";
    image.alt = getPieceName(pieceType);
    image.draggable = false;

    option.appendChild(image);
    option.addEventListener("click", () => choosePromotion(pieceType));
    menu.appendChild(option);
  }

  chessboard.appendChild(menu);
}

function getPieceName(pieceType) {
  const names = {
    Q: "queen",
    R: "rook",
    B: "bishop",
    N: "knight",
  };

  return names[pieceType];
}

function choosePromotion(pieceType) {
  if (!pendingPromotion) return;

  const { square, color, pieceImage } = pendingPromotion;
  const promotedPiece = color + pieceType;

  boardState[square] = promotedPiece;
  pieceImage.src = "./pieces/" + promotedPiece + ".png";
  pieceImage.alt = promotedPiece;

  document.querySelector(".promotion-menu")?.remove();
  pendingPromotion = null;

  finishTurn();
}

function finishTurn() {
  currentTurn = currentTurn === "w" ? "b" : "w";
  updateTurnIndicator();
  clearMoveIndicators();
  updateGameStatus();

  console.log("current board state:", boardState);
  console.log("current turn:", currentTurn);
}

function updateTurnIndicator() {
  const blackPlayer = document.getElementById("black-player");
  const whitePlayer = document.getElementById("white-player");
  const blackStatus = document.getElementById("black-status");
  const whiteStatus = document.getElementById("white-status");

  if (currentTurn === "w") {
    whitePlayer.classList.add("active");
    blackPlayer.classList.remove("active");
    whiteStatus.textContent = "your turn";
    blackStatus.textContent = "waiting";
  } else {
    blackPlayer.classList.add("active");
    whitePlayer.classList.remove("active");
    blackStatus.textContent = "your turn";
    whiteStatus.textContent = "waiting";
  }
}

function resetGame() {
  boardState = { ...startingPieces };
  currentTurn = "w";
  gameState.castlingRights = { wK: true, wQ: true, bK: true, bQ: true };
  gameState.enPassantTarget = null;
  gameState.gameOver = false;
  pendingPromotion = null;
  document.querySelector(".promotion-menu")?.remove();

  selectedSquare = null;
  draggedPiece = null;
  sourceSquare = null;
  isDragging = false;
  wasDragged = false;

  resultOverlay.hidden = true;
  createBoard();
  startingPosition();
  updateTurnIndicator();
  updateGameStatus();
}

playAgainButton.addEventListener("click", resetGame);

// dragging
document.addEventListener("dragstart", (event) => {
  if (event.target.closest(".piece")) event.preventDefault();
});

document.addEventListener("click", (event) => {
  if (pendingPromotion) return;

  if (wasDragged) {
    wasDragged = false;
    return;
  }

  const square = event.target.closest(".square");
  if (!square || !chessboard.contains(square)) {
    deselectPiece();
    return;
  }

  const piece = square.querySelector(".piece");
  const clickedPiece = boardState[square.id];

  if (square === selectedSquare) {
    deselectPiece();
    return;
  }

  if (selectedSquare && clickedPiece && clickedPiece[0] === currentTurn) {
    selectPiece(square);
    return;
  }

  if (selectedSquare) {
    if (movePiece(selectedSquare, square)) deselectPiece();
    return;
  }

  if (!piece || !clickedPiece || clickedPiece[0] !== currentTurn) return;
  selectPiece(square);
});

chessboard.addEventListener("mousedown", (event) => {
  if (pendingPromotion) return;

  const piece = event.target.closest(".piece");
  if (!piece) return;
  event.preventDefault();

  const square = piece.parentElement;
  const pieceCode = boardState[square.id];
  if (!pieceCode || pieceCode[0] !== currentTurn || gameState.gameOver) return;

  draggedPiece = piece;
  sourceSquare = square;
  const pieceRect = piece.getBoundingClientRect();
  pieceWidth = pieceRect.width;
  pieceHeight = pieceRect.height;
  startX = event.clientX;
  startY = event.clientY;
});

document.addEventListener("mousemove", (event) => {
  if (!draggedPiece) return;

  const distanceX = event.clientX - startX;
  const distanceY = event.clientY - startY;

  if (!isDragging && Math.sqrt(distanceX ** 2 + distanceY ** 2) > 5) {
    isDragging = true;
    wasDragged = true;
    selectPiece(sourceSquare);

    draggedPiece.style.position = "fixed";
    draggedPiece.style.width = pieceWidth + "px";
    draggedPiece.style.height = pieceHeight + "px";
    draggedPiece.style.zIndex = "1000";
    draggedPiece.style.pointerEvents = "none";
    draggedPiece.style.transform = "none";
    draggedPiece.style.margin = "0";
  }

  if (isDragging) {
    draggedPiece.style.left = event.clientX - pieceWidth / 2 + "px";
    draggedPiece.style.top = event.clientY - pieceHeight / 2 + "px";
  }
});

window.addEventListener("mouseup", (event) => {
  if (!draggedPiece) return;
  const piece = draggedPiece;

  if (isDragging) {
    const destination = document.elementFromPoint(event.clientX, event.clientY)?.closest(".square");
    if (destination && chessboard.contains(destination) && destination !== sourceSquare) {
      movePiece(sourceSquare, destination);
    }

    piece.removeAttribute("style");
    deselectPiece();
    setTimeout(() => {
      wasDragged = false;
    }, 0);
  }

  draggedPiece = null;
  sourceSquare = null;
  isDragging = false;
});

createBoard();
startingPosition();
updateTurnIndicator();
updateGameStatus();
