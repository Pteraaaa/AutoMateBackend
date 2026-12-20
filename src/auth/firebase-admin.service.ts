import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { readFileSync } from 'node:fs';
import {
    App,
    cert,
    getApp,
    getApps,
    initializeApp,
} from 'firebase-admin/app';
import { Auth, getAuth } from 'firebase-admin/auth';

    @Injectable()
    export class FirebaseAdminService {
    private readonly firebaseApp: App;
    private readonly firebaseAuth: Auth;

    constructor(private readonly configService: ConfigService) {
        const serviceAccountPath = this.configService.get<string>(
        'FIREBASE_SERVICE_ACCOUNT_PATH',
        );

        if (!serviceAccountPath) {
        throw new Error('FIREBASE_SERVICE_ACCOUNT_PATH is not configured');
        }

        const serviceAccount = JSON.parse(
        readFileSync(serviceAccountPath, 'utf8'),
        );

        this.firebaseApp =
        getApps().length > 0
            ? getApp()
            : initializeApp({
                credential: cert(serviceAccount),
            });

        this.firebaseAuth = getAuth(this.firebaseApp);
    }

    async verifyIdToken(idToken: string) {
        return this.firebaseAuth.verifyIdToken(idToken, true);
    }
}