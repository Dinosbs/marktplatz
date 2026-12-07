<script setup lang="ts">
import { computed, ref } from 'vue'
import { api } from '@/api'
import AppAvatar from '@/components/base/AppAvatar.vue'
import AppButton from '@/components/base/AppButton.vue'
import AppIcon from '@/components/base/AppIcon.vue'
import EmptyState from '@/components/base/EmptyState.vue'
import ListingGrid from '@/components/listing/ListingGrid.vue'
import { useQuery } from '@/composables/useQuery'
import { fullName, plural } from '@/lib/format'
import { useSession } from '@/stores/session'
import type { User } from '@/types'

const props = defineProps<{ id: string }>()
const session = useSession()
const user = ref<User>()
const missing = ref(false)
session.getUser(props.id).then((u) => (user.value = u)).catch(() => (missing.value = true))
const { data, loading } = useQuery(() => `profile:${props.id}`, () => api.searchListings({ ownerId: props.id, pageSize: 60 }))
const me = computed(() => props.id === session.me.id)
const following = computed(() => session.follows.has(props.id))
</script>

<template>
  <EmptyState v-if="missing" icon="person" title="Diese Person gibt es hier nicht" text="Vielleicht arbeitet sie nicht mehr im Unternehmen."><AppButton to="/">Zur Startseite</AppButton></EmptyState>
  <div v-else>
    <section class="prof">
      <div v-if="user" class="wrap prof__in">
        <AppAvatar :user="user" :size="128" />
        <div class="prof__text">
          <h1>{{ fullName(user) }}</h1>
          <p>{{ user.department }}, {{ session.locationName(user.locationId) }}</p>
          <p v-if="user.about" class="prof__about">{{ user.about }}</p>
          <ul class="prof__facts">
            <li><AppIcon name="calendar3" />dabei seit {{ new Date(user.memberSince).getFullYear() }}</li>
            <li v-if="user.responseHint"><AppIcon name="lightning-charge" />{{ user.responseHint }}</li>
          </ul>
        </div>
        <AppButton v-if="me" variant="secondary" icon="pencil" to="/einstellungen">Profil bearbeiten</AppButton>
        <AppButton v-else-if="session.tenant.features.follow" :variant="following ? 'secondary' : 'primary'" :icon="following ? 'person-check-fill' : 'person-plus'" @click="session.toggleFollow(user)">{{ following ? 'Folge ich' : 'Folgen' }}</AppButton>
      </div>
    </section>
    <div class="wrap" style="padding-top: var(--s-8)">
      <div class="section-head"><h2>{{ data ? plural(data.total, 'Anzeige', 'Anzeigen') : 'Anzeigen' }}</h2></div>
      <EmptyState v-if="data && !data.total" icon="pin-angle" title="Gerade nichts am Brett" :text="me ? 'Deine Anzeigen erscheinen hier.' : `${user?.firstName ?? ''} hat im Moment keine Anzeige online.`" />
      <ListingGrid v-else :items="data?.items" :loading="loading" :skeletons="4" />
    </div>
  </div>
</template>

<style>
.prof { background: var(--brand-soft); min-height: 226px; }
.prof__in { display: flex; align-items: center; gap: clamp(20px, 3vw, 40px); padding-block: var(--s-10); }
.prof .avatar { animation: fav-pop 620ms var(--ease-bounce); }
.prof__text { flex: 1; min-width: 0; }
.prof h1 { font-size: clamp(30px, 4vw, 46px); font-weight: 700; }
.prof__about { margin-top: 10px; font-size: 18px; max-width: 56ch; }
.prof__facts { display: flex; flex-wrap: wrap; gap: 4px 24px; margin-top: 12px; color: var(--ink-2); }
.prof__facts li { display: flex; align-items: center; gap: 10px; }
.prof__facts .icon { color: var(--brand-text); }
@media (max-width: 760px) {
  .prof__in { flex-wrap: wrap; padding-block: var(--s-6); }
  .prof .avatar { --size: 84px !important; }
  .prof__text { flex-basis: 60%; }
  .prof__in > .btn { width: 100%; }
}
</style>
