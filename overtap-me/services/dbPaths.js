// 🗺️ Firebase RTDB-ის მისამართების ერთადერთი წყარო — აქამდე ~35 inline template იყო.
// სქემის ცვლილება ახლა ერთი ფაილის საქმეა.
export const dbPaths = {
  rooms: () => 'rooms',
  room: (roomId) => `rooms/${roomId}`,
  roomStatus: (roomId) => `rooms/${roomId}/status`,
  roomPlayerCount: (roomId) => `rooms/${roomId}/playerCount`,
  players: (roomId) => `rooms/${roomId}/players`,
  player: (roomId, uid) => `rooms/${roomId}/players/${uid}`,
  playerScore: (roomId, uid) => `rooms/${roomId}/players/${uid}/score`,

  users: () => 'users',
  user: (uid) => `users/${uid}`,
  userRank: (uid) => `users/${uid}/rank`,
};
