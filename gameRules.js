import {
  getBishopMoves,
  getRookMoves,
  getQueenMoves,
  getKingMoves,
  getKnightMoves,
  getPawnMoves,
  bishopDirections,
  rookDirections,
  queenDirections,
  knightDirections,
  kingDirections,
} from "./moveRules.js";

const boardLetters = ["a", "b", "c", "d", "e", "f", "g", "h"];

function getCoordinates(square) {
  return { row: 8 - Number(square[1]), col: boardLetters.indexOf(square[0]) };
}

function getSquare(row, col) {
  if (row < 0 || row > 7 || col < 0 || col > 7) return null;
  return boardLetters[col] + (8 - row);
}

export function findKing(boardState, color) {
  for (const [square, piece] of Object.entries(boardState)) {
    if (piece === color + "K") return square;
  }
  return null;
}

// sliding attacks include the first occupied square, then stop
function getSlidingAttacks(boardState, sourceSquare, directions) {
  const attackedSquares = [];
  const { row, col } = getCoordinates(sourceSquare);

  for (const [rowDirection, colDirection] of directions) {
    for (let step = 1; step < 8; step++) {
      const square = getSquare(
        row + rowDirection * step,
        col + colDirection * step,
      );
      if (!square) break;

      attackedSquares.push(square);
      if (boardState[square]) break;
    }
  }

  return attackedSquares;
}

export function getPawnAttacks(boardState, sourceSquare) {
  const attackedSquares = [];
  const movingPiece = boardState[sourceSquare];
  if (!movingPiece || movingPiece[1] !== "P") return attackedSquares;

  const { row, col } = getCoordinates(sourceSquare);
  const direction = movingPiece[0] === "w" ? -1 : 1;

  for (const colDirection of [-1, 1]) {
    const square = getSquare(row + direction, col + colDirection);
    if (square) attackedSquares.push(square);
  }

  return attackedSquares;
}

function getLeaperAttacks(sourceSquare, directions) {
  const { row, col } = getCoordinates(sourceSquare);
  return directions
    .map(([rowDirection, colDirection]) =>
      getSquare(row + rowDirection, col + colDirection),
    )
    .filter(Boolean);
}

function getPieceAttacks(boardState, sourceSquare) {
  const piece = boardState[sourceSquare];
  if (!piece) return [];

  switch (piece[1]) {
    case "P":
      return getPawnAttacks(boardState, sourceSquare);
    case "N":
      return getLeaperAttacks(sourceSquare, knightDirections);
    case "B":
      return getSlidingAttacks(boardState, sourceSquare, bishopDirections);
    case "R":
      return getSlidingAttacks(boardState, sourceSquare, rookDirections);
    case "Q":
      return getSlidingAttacks(boardState, sourceSquare, queenDirections);
    case "K":
      return getLeaperAttacks(sourceSquare, kingDirections);
    default:
      return [];
  }
}

export function getAttackedSquares(boardState, attackingColor) {
  const attackedSquares = new Set();

  for (const [square, piece] of Object.entries(boardState)) {
    if (piece[0] !== attackingColor) continue;
    for (const attackedSquare of getPieceAttacks(boardState, square)) {
      attackedSquares.add(attackedSquare);
    }
  }

  return [...attackedSquares];
}

export function isSquareAttacked(boardState, square, attackingColor) {
  return getAttackedSquares(boardState, attackingColor).includes(square);
}

export function isKingInCheck(boardState, color) {
  const kingSquare = findKing(boardState, color);
  if (!kingSquare) return true;
  const opponentColor = color === "w" ? "b" : "w";
  return isSquareAttacked(boardState, kingSquare, opponentColor);
}

function getCastlingMoves(boardState, sourceSquare, gameState) {
  const possibleMoves = [];
  const king = boardState[sourceSquare];
  if (!king || king[1] !== "K") return possibleMoves;

  const color = king[0];
  const opponentColor = color === "w" ? "b" : "w";
  const homeRank = color === "w" ? "1" : "8";
  if (sourceSquare !== "e" + homeRank || isKingInCheck(boardState, color))
    return possibleMoves;

  const rights = gameState.castlingRights || {};

  if (
    rights[color + "K"] &&
    boardState["h" + homeRank] === color + "R" &&
    !boardState["f" + homeRank] &&
    !boardState["g" + homeRank] &&
    !isSquareAttacked(boardState, "f" + homeRank, opponentColor) &&
    !isSquareAttacked(boardState, "g" + homeRank, opponentColor)
  ) {
    possibleMoves.push("g" + homeRank);
  }

  if (
    rights[color + "Q"] &&
    boardState["a" + homeRank] === color + "R" &&
    !boardState["b" + homeRank] &&
    !boardState["c" + homeRank] &&
    !boardState["d" + homeRank] &&
    !isSquareAttacked(boardState, "d" + homeRank, opponentColor) &&
    !isSquareAttacked(boardState, "c" + homeRank, opponentColor)
  ) {
    possibleMoves.push("c" + homeRank);
  }

  return possibleMoves;
}

function getPseudoLegalMoves(boardState, sourceSquare, gameState) {
  const movingPiece = boardState[sourceSquare];
  if (!movingPiece) return [];

  let possibleMoves = [];

  switch (movingPiece[1]) {
    case "B":
      possibleMoves = getBishopMoves(boardState, sourceSquare);
      break;
    case "R":
      possibleMoves = getRookMoves(boardState, sourceSquare);
      break;
    case "Q":
      possibleMoves = getQueenMoves(boardState, sourceSquare);
      break;
    case "K":
      possibleMoves = getKingMoves(boardState, sourceSquare);
      possibleMoves.push(
        ...getCastlingMoves(boardState, sourceSquare, gameState),
      );
      break;
    case "N":
      possibleMoves = getKnightMoves(boardState, sourceSquare);
      break;
    case "P": {
      possibleMoves = getPawnMoves(boardState, sourceSquare);
      if (gameState.enPassantTarget) {
        const { row, col } = getCoordinates(sourceSquare);
        const direction = movingPiece[0] === "w" ? -1 : 1;

        for (const colDirection of [-1, 1]) {
          const targetSquare = getSquare(row + direction, col + colDirection);
          if (
            targetSquare !== gameState.enPassantTarget ||
            boardState[targetSquare]
          )
            continue;

          const capturedPawnSquare = targetSquare[0] + sourceSquare[1];
          const capturedPawn = boardState[capturedPawnSquare];
          if (capturedPawn === (movingPiece[0] === "w" ? "bP" : "wP")) {
            possibleMoves.push(targetSquare);
          }
        }
      }
      break;
    }
    default:
      return [];
  }

  return possibleMoves;
}

function simulateMove(boardState, sourceSquare, destinationSquare, gameState) {
  const simulatedBoard = { ...boardState };
  const movingPiece = simulatedBoard[sourceSquare];
  const capturedPiece = simulatedBoard[destinationSquare];

  const isEnPassant =
    movingPiece[1] === "P" &&
    destinationSquare === gameState.enPassantTarget &&
    !capturedPiece &&
    sourceSquare[0] !== destinationSquare[0];

  if (isEnPassant)
    delete simulatedBoard[destinationSquare[0] + sourceSquare[1]];

  simulatedBoard[destinationSquare] = movingPiece;
  delete simulatedBoard[sourceSquare];

  if (
    movingPiece[1] === "K" &&
    Math.abs(
      boardLetters.indexOf(destinationSquare[0]) -
        boardLetters.indexOf(sourceSquare[0]),
    ) === 2
  ) {
    const rank = sourceSquare[1];
    const rookSource = destinationSquare[0] === "g" ? "h" + rank : "a" + rank;
    const rookDestination =
      destinationSquare[0] === "g" ? "f" + rank : "d" + rank;
    simulatedBoard[rookDestination] = simulatedBoard[rookSource];
    delete simulatedBoard[rookSource];
  }

  // promotion changes the pawn into a queen for king-safety simulation
  if (
    movingPiece[1] === "P" &&
    (destinationSquare[1] === "8" || destinationSquare[1] === "1")
  ) {
    simulatedBoard[destinationSquare] = movingPiece[0] + "Q";
  }

  return simulatedBoard;
}

export function getLegalMoves(boardState, sourceSquare, gameState = {}) {
  const movingPiece = boardState[sourceSquare];
  if (!movingPiece) return [];

  const possibleMoves = getPseudoLegalMoves(
    boardState,
    sourceSquare,
    gameState,
  );
  const legalMoves = [];

  for (const destinationSquare of possibleMoves) {
    const targetPiece = boardState[destinationSquare];
    if (targetPiece && targetPiece[1] === "K") continue;

    const simulatedBoard = simulateMove(
      boardState,
      sourceSquare,
      destinationSquare,
      gameState,
    );
    if (!isKingInCheck(simulatedBoard, movingPiece[0]))
      legalMoves.push(destinationSquare);
  }

  return legalMoves;
}

export function getAllLegalMoves(boardState, color, gameState = {}) {
  const allMoves = [];

  for (const [sourceSquare, piece] of Object.entries(boardState)) {
    if (piece[0] !== color) continue;
    for (const destinationSquare of getLegalMoves(
      boardState,
      sourceSquare,
      gameState,
    )) {
      allMoves.push({ from: sourceSquare, to: destinationSquare });
    }
  }

  return allMoves;
}

export function getGameStatus(boardState, currentTurn, gameState = {}) {
  const inCheck = isKingInCheck(boardState, currentTurn);
  const legalMoves = getAllLegalMoves(boardState, currentTurn, gameState);

  if (legalMoves.length === 0 && inCheck) {
    return {
      status: "checkmate",
      isCheck: true,
      isCheckmate: true,
      isStalemate: false,
      winner: currentTurn === "w" ? "b" : "w",
    };
  }

  if (legalMoves.length === 0 && !inCheck) {
    return {
      status: "stalemate",
      isCheck: false,
      isCheckmate: false,
      isStalemate: true,
      winner: null,
    };
  }

  return {
    status: inCheck ? "check" : "playing",
    isCheck: inCheck,
    isCheckmate: false,
    isStalemate: false,
    winner: null,
  };
}

export function updateGameStateAfterMove(
  gameState,
  movingPiece,
  sourceSquare,
  destinationSquare,
  capturedPiece,
) {
  const color = movingPiece[0];

  if (movingPiece[1] === "K") {
    gameState.castlingRights[color + "K"] = false;
    gameState.castlingRights[color + "Q"] = false;
  }

  if (movingPiece[1] === "R") {
    if (sourceSquare === "h1") gameState.castlingRights.wK = false;
    if (sourceSquare === "a1") gameState.castlingRights.wQ = false;
    if (sourceSquare === "h8") gameState.castlingRights.bK = false;
    if (sourceSquare === "a8") gameState.castlingRights.bQ = false;
  }

  if (capturedPiece === "wR") {
    if (destinationSquare === "h1") gameState.castlingRights.wK = false;
    if (destinationSquare === "a1") gameState.castlingRights.wQ = false;
  }

  if (capturedPiece === "bR") {
    if (destinationSquare === "h8") gameState.castlingRights.bK = false;
    if (destinationSquare === "a8") gameState.castlingRights.bQ = false;
  }

  gameState.enPassantTarget = null;

  if (
    movingPiece[1] === "P" &&
    Math.abs(Number(destinationSquare[1]) - Number(sourceSquare[1])) === 2
  ) {
    const middleRank =
      (Number(sourceSquare[1]) + Number(destinationSquare[1])) / 2;
    gameState.enPassantTarget = sourceSquare[0] + middleRank;
  }
}
