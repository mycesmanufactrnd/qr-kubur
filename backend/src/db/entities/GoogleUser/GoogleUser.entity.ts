// @ts-nocheck
import {
  Entity,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  Column,
  OneToMany,
  ManyToOne,
  JoinColumn,
  Index,
} from "typeorm";
import { GoogleUserRecord } from "./GoogleUserRecord.entity.js";
import { DeathCharityMember } from "../DeathCharity/DeathCharityMember.entity.js";
import {
  encryptField,
  decryptField,
} from "../../../helpers/cryptoHelper.js";

// A public (non-admin) account. Despite the name it holds Google AND Apple
// sign-ins (Apple added 2026-12-09) — see helpers/googleIdToken.ts.
@Entity("googleuser")
export class GoogleUser {
    @PrimaryGeneratedColumn()
    id!: number;

    @Column("varchar", { length: 255, nullable: true })
    name?: string;

    @Column("varchar", { length: 255, nullable: true })
    email?: string;

    // Firebase Auth uid of the sign-in that owns this account. NULL on rows
    // from before 2026-12-09 until that user signs in again (matched by email,
    // then filled in by auth.loginGoogle).
    @Index({ unique: true })
    @Column("varchar", { length: 128, nullable: true })
    firebaseuid?: string | null;

    // "google.com" | "apple.com" — the sign-in method that created the account.
    // One account per email: the other method is refused for the same email
    // until this account is deleted. NULL = a pre-Apple row, i.e. Google.
    @Column("varchar", { length: 32, nullable: true })
    provider?: string | null;

    @Column("varchar", { length: 255, nullable: true })
    picture?: string;

    @OneToMany(() => GoogleUserRecord, (records) => records.googleuser)
    records?: GoogleUserRecord[] | [];

    // Copied from the kariah registration (deathCharityMember.registerKariah).
    // Same encryption as DeathCharityMember.icnumber/phone.
    @Column("varchar", {
      length: 255,
      nullable: true,
      transformer: {
        to: (value?: string | null) => (value ? encryptField(value) : value),
        from: (value?: string | null) => (value ? decryptField(value) : value),
      },
    })
    icnumber?: string | null;

    // hashForSearch(icnumber), set explicitly by registerKariah. No
    // @BeforeUpdate hook: saving a row loaded with a partial select would
    // recompute it from an unloaded icnumber and wipe it.
    @Column("varchar", { length: 64, nullable: true })
    icnumberhash?: string | null;

    @Column("varchar", {
      length: 255,
      nullable: true,
      transformer: {
        to: (value?: string | null) => (value ? encryptField(value) : value),
        from: (value?: string | null) => (value ? decryptField(value) : value),
      },
    })
    phone?: string | null;

    // Set by the user from Settings > Account (google.updateMyProfile).
    // "text" like DeathCharityMember.address: the encrypted value is ~1.4x
    // the plaintext plus a prefix, which would overflow a varchar(255).
    @Column("text", {
      nullable: true,
      transformer: {
        to: (value?: string | null) => (value ? encryptField(value) : value),
        from: (value?: string | null) => (value ? decryptField(value) : value),
      },
    })
    address?: string | null;

    // The kariah member this account registered as.
    @Index()
    @Column("integer", { nullable: true })
    deathCharityMemberId?: number | null;

    @ManyToOne(() => DeathCharityMember, { nullable: true, onDelete: "SET NULL" })
    @JoinColumn({ name: "deathCharityMemberId" })
    deathCharityMember?: DeathCharityMember | null;

    @CreateDateColumn({ name: "createdat" })
    createdat!: Date;
}
