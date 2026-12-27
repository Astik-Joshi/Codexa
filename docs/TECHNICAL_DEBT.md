# Technical Debt Log

## Current Technical Debt

### High Priority

1. **Refresh Token Storage Not Implemented**
   - Location: `packages/api/src/index.ts:287-288`, `packages/api/src/index.ts:395-396`, `packages/api/src/index.ts:471-472`
   - Impact: Token revocation not working
   - Fix: Implement Redis storage for refresh tokens with user ID mapping

2. **Docker Integration Incomplete**
   - Location: `packages/execution/package.json` - has `dockerode` dependency
   - Impact: Code execution service cannot actually run code
   - Fix: Implement container creation, execution, and cleanup

3. **Collaboration Service Minimal**
   - Location: `packages/collaboration/src/index.ts`
   - Impact: No real-time synchronization
   - Fix: Implement full WebSocket server with Yjs integration

4. **Frontend is Empty**
   - Location: `packages/frontend/` - directory exists but no implementation
   - Impact: No user interface
   - Fix: Implement Next.js app with all pages and components

### Medium Priority

5. **API Response Inconsistency**
   - Current: Different response shapes in different endpoints
   - Impact: Harder to consume API
   - Fix: Standardize all responses to match ApiResponse<T> interface

6. **Missing Input Validation**
   - Location: Query parameters need validation
   - Impact: Potential injection attacks
   - Fix: Add Zod schema validation for all inputs

7. **Error Handling Gaps**
   - Some routes don't have proper try-catch
   - Impact: Potential unhandled exceptions
   - Fix: Add comprehensive error handling

8. **Test Coverage Missing**
   - No tests exist for packages/api/src/index.ts
   - Impact: Cannot verify code works correctly
   - Fix: Write tests for all endpoints (TDD approach)

9. **Hardcoded Default JWT Secret**
   - Location: Multiple places in `packages/api/src/index.ts`
   - Impact: Security risk if not configured
   - Fix: Remove default, require environment variable

### Low Priority

10. **Console.log Statements**
    - Location: Error handlers use `console.error`
    - Impact: Production logging should be structured
    - Fix: Implement proper logger (pino/winston)

11. **Missing Redis Client**
    - Location: API service needs to connect to Redis
    - Impact: Session storage unavailable
    - Fix: Add ioredis client with connection pooling

12. **TypeScript Strict Mode Issues**
    - Some strict null checks may be bypassed
    - Fix: Run tsc --noEmit and fix all errors

## Technical Decisions to Document

1. Why Next.js 15 (App Router) over Pages Router
2. Why Yjs (CRDT) over OT for real-time collaboration
3. Why Docker for code execution over direct Process.spawn
4. Why separate Execution Service over colocated handlers
5. Why JWT with refresh tokens over Session-based auth

## Refactoring Targets

### When Ready:
1. Extract repository layer for database operations
2. Create error classes hierarchy
3. Implement Request/Response DTOs
4. Add middleware pipeline for cross-cutting concerns
5. Extract route handlers into separate files

## Deprecations

None.

## Future Improvements

1. **GraphQL API**: Consider GraphQL for flexible queries
2. **WebSocket for Real-time Updates**: Beyond collaboration service
3. **Background Jobs**: For long-running tasks
4. **Event Sourcing**: For audit trail and replay capability
5. **Multi-region Deployment**: For global users

## Performance Considerations

1. **N+1 Query Problem**: Check document queries don't cause N+1
2. **Cache Invalidation**: Redis cache strategy needed
3. **Connection Pooling**: PostgreSQL connection limits
4. **WebSocket Connection Limits**: Horizontal scaling needed