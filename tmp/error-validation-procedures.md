# Error Handling Validation Procedures

## Manual Testing Checklist for Session Recovery

### Prerequisites
- Backend running on default port
- Frontend built and running (`npm run dev`)
- Browser dev tools open (F12)

### Test 1: WebSocket Connection Failure
**Scenario**: Backend is unreachable during initial connection

**Steps**:
1. Stop backend server
2. Open frontend in browser
3. Check browser console and UI

**Expected Results**:
- [ ] Console shows: "WebSocket connection failed"
- [ ] UI shows connection status indicator (if implemented)
- [ ] No JavaScript errors or crashes
- [ ] Page remains interactive

**Commands**:
```bash
# Terminal 1: Stop backend (if running via systemctl/docker)
sudo systemctl stop elysia-backend
# OR
docker-compose down

# Terminal 2: Check frontend still builds
cd /opt/elysia-frontend
npm run build
```

### Test 2: WebSocket Connection Drop During Session
**Scenario**: Connection lost after successful initial connection

**Steps**:
1. Start backend, connect frontend
2. Verify connection established in Network tab
3. Stop backend while frontend is connected
4. Wait 30 seconds
5. Check console and UI behavior

**Expected Results**:
- [ ] Console shows reconnection attempts
- [ ] UI updates to show disconnected state
- [ ] No memory leaks (check Memory tab)
- [ ] Graceful degradation of features

### Test 3: Session State Recovery
**Scenario**: Connection restored after temporary loss

**Steps**:
1. Establish connection, send some messages/actions
2. Note current session state
3. Restart backend (keep frontend running)
4. Wait for automatic reconnection
5. Verify session state

**Expected Results**:
- [ ] Connection re-establishes automatically
- [ ] Previous session state restored
- [ ] No duplicate event handlers
- [ ] UI updates correctly

### Test 4: Malformed Message Handling
**Scenario**: Backend sends invalid JSON or unexpected message format

**Steps**:
1. Use browser console to simulate bad messages
2. Run: `simulate-errors.js` script in browser console
3. Check error handling

**Expected Results**:
- [ ] Invalid messages logged but don't crash app
- [ ] Connection remains stable
- [ ] Error boundaries catch issues
- [ ] User sees appropriate feedback

### Test 5: Build Validation
**Scenario**: Ensure error handling doesn't break production build

**Steps**:
```bash
cd /opt/elysia-frontend
npm run build:clean
```

**Expected Results**:
- [ ] Build completes without TypeScript errors
- [ ] No console warnings about error handling code
- [ ] Export generates static files successfully

### Test 6: Memory Leak Detection
**Scenario**: Verify no memory leaks during connection cycles

**Steps**:
1. Open Chrome DevTools > Memory tab
2. Take heap snapshot
3. Disconnect/reconnect 10 times
4. Force garbage collection (DevTools > Performance > Collect garbage)
5. Take another heap snapshot
6. Compare memory usage

**Expected Results**:
- [ ] Memory usage returns to baseline after GC
- [ ] No significant increase in event listeners
- [ ] WebSocket objects properly cleaned up

## Quick Validation Commands

### Backend Status Check
```bash
# Check if backend is running
curl -f http://localhost:8000/health || echo "Backend not responding"

# Check WebSocket endpoint
nc -zv localhost 8000 || echo "WebSocket port not accessible"
```

### Frontend Build Validation
```bash
cd /opt/elysia-frontend
npm run lint && echo "✓ Linting passed" || echo "✗ Linting failed"
npm run build && echo "✓ Build passed" || echo "✗ Build failed"
```

### Browser Console Checks
Open browser console and verify:
```javascript
// Check if error handling is loaded
console.log(typeof window.onerror, typeof window.addEventListener);

// Verify WebSocket connection
console.log(navigator.onLine ? "Online" : "Offline");
```

## Validation Schedule
- [ ] Run full checklist before any release
- [ ] Test connection failures weekly
- [ ] Validate build process daily
- [ ] Memory leak check monthly

## Common Issues and Solutions

### Issue: WebSocket connection hangs
**Check**: Network tab for pending connections
**Solution**: Verify backend WebSocket endpoint

### Issue: Build fails with TypeScript errors
**Check**: Run `npm run lint` for specific errors
**Solution**: Fix type issues in error handling code

### Issue: Memory grows during reconnects
**Check**: Chrome DevTools Memory tab
**Solution**: Ensure proper cleanup in useEffect hooks

## Success Criteria
All checkboxes must pass for validation to be considered successful.