const boardLetters = ["a", "b", "c", "d", "e", "f", "g", "h"];

// shared movement directions used by movement and attack calculations
export const bishopDirections = [
  [-1, -1],
  [-1, 1],
  [1, -1],
  [1, 1],
];

export const rookDirections = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
];

export const queenDirections = [...bishopDirections, ...rookDirections];

export const knightDirections = [
  [-2, -1],
  [-2, 1],
  [-1, -2],
  [-1, 2],
  [1, -2],
  [1, 2],
  [2, -1],
  [2, 1],
];

export const kingDirections = queenDirections;

function getSlidingMoves(boardState, sourceSquare, pieceType, directions) {
  const possibleMoves = [];
  const movingPiece = boardState[sourceSquare];

  if (!movingPiece || movingPiece[1] !== pieceType) return possibleMoves;

  const rank = Number(sourceSquare[1]);
  const file = sourceSquare[0];
  const startRow = 8 - rank;
  const startCol = boardLetters.indexOf(file);
  const movingColor = movingPiece[0];

  for (const [rowDirection, colDirection] of directions) {
    for (let step = 1; step < 8; step++) {
      const newRow = startRow + rowDirection * step;
      const newCol = startCol + colDirection * step;

      if (newRow < 0 || newRow > 7 || newCol < 0 || newCol > 7) break;

      const squarePosition = boardLetters[newCol] + (8 - newRow);
      const targetPiece = boardState[squarePosition];

      if (!targetPiece) {
        possibleMoves.push(squarePosition);
        continue;
      }

      if (targetPiece[0] !== movingColor) possibleMoves.push(squarePosition);
      break;
    }
  }

  return possibleMoves;
}

export function getBishopMoves(boardState, sourceSquare) {
  return getSlidingMoves(boardState, sourceSquare, "B", bishopDirections);
}

export function getRookMoves(boardState, sourceSquare) {
  return getSlidingMoves(boardState, sourceSquare, "R", rookDirections);
}

export function getQueenMoves(boardState, sourceSquare) {
  return getSlidingMoves(boardState, sourceSquare, "Q", queenDirections);
}

export function getKnightMoves(boardState, sourceSquare) {
  const possibleMoves = [];
  const movingPiece = boardState[sourceSquare];

  if (!movingPiece || movingPiece[1] !== "N") return possibleMoves;

  const startRow = 8 - Number(sourceSquare[1]);
  const startCol = boardLetters.indexOf(sourceSquare[0]);
  const movingColor = movingPiece[0];

  for (const [rowDirection, colDirection] of knightDirections) {
    const newRow = startRow + rowDirection;
    const newCol = startCol + colDirection;

    if (newRow < 0 || newRow > 7 || newCol < 0 || newCol > 7) continue;

    const squarePosition = boardLetters[newCol] + (8 - newRow);
    const targetPiece = boardState[squarePosition];

    if (!targetPiece || targetPiece[0] !== movingColor) {
      possibleMoves.push(squarePosition);
    }
  }

  return possibleMoves;
}

export function getKingMoves(boardState, sourceSquare) {
  const possibleMoves = [];
  const movingPiece = boardState[sourceSquare];

  if (!movingPiece || movingPiece[1] !== "K") return possibleMoves;

  const startRow = 8 - Number(sourceSquare[1]);
  const startCol = boardLetters.indexOf(sourceSquare[0]);
  const movingColor = movingPiece[0];

  for (const [rowDirection, colDirection] of kingDirections) {
    const newRow = startRow + rowDirection;
    const newCol = startCol + colDirection;

    if (newRow < 0 || newRow > 7 || newCol < 0 || newCol > 7) continue;

    const squarePosition = boardLetters[newCol] + (8 - newRow);
    const targetPiece = boardState[squarePosition];

    if (!targetPiece || targetPiece[0] !== movingColor) {
      possibleMoves.push(squarePosition);
    }
  }

  return possibleMoves;
}

export function getPawnMoves(boardState, sourceSquare) {
  const possibleMoves = [];
  const movingPiece = boardState[sourceSquare];

  if (!movingPiece || movingPiece[1] !== "P") return possibleMoves;

  const rank = Number(sourceSquare[1]);
  const startRow = 8 - rank;
  const startCol = boardLetters.indexOf(sourceSquare[0]);
  const movingColor = movingPiece[0];
  const direction = movingColor === "w" ? -1 : 1;
  const startingRank = movingColor === "w" ? 2 : 7;
  const newRow = startRow + direction;

  if (newRow >= 0 && newRow <= 7) {
    const squarePosition = boardLetters[startCol] + (8 - newRow);

    if (!boardState[squarePosition]) {
      possibleMoves.push(squarePosition);

      if (rank === startingRank) {
        const twoStepRow = startRow + direction * 2;
        const twoStepPosition = boardLetters[startCol] + (8 - twoStepRow);
        if (!boardState[twoStepPosition]) possibleMoves.push(twoStepPosition);
      }
    }
  }

  // pawn captures diagonally
  for (const colDirection of [-1, 1]) {
    const captureRow = startRow + direction;
    const captureCol = startCol + colDirection;

    if (captureRow < 0 || captureRow > 7 || captureCol < 0 || captureCol > 7)
      continue;

    const capturePosition = boardLetters[captureCol] + (8 - captureRow);
    const targetPiece = boardState[capturePosition];

    if (targetPiece && targetPiece[0] !== movingColor) {
      possibleMoves.push(capturePosition);
    }
  }

  return possibleMoves;
}
